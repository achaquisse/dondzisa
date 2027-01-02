import {
  certificateFileName,
  certificatePdf,
  certificatePlaceDate,
  certificateSettings,
  certificateText,
  nextCertificateNumber,
} from "../data/certificate.ts";
import type { CertificateDocument } from "../data/certificate.ts";
import { blobBase64, saveBlob, shareReceiptFile } from "../data/receiptPdf.ts";
import {
  certificateMessage,
  isEmail,
  whatsappRecipients,
} from "../data/receiptDelivery.ts";
import type {
  ReceiptChannel,
  ReceiptDeliveryResult,
} from "../data/receiptDelivery.ts";
import { todayInMaputo } from "../data/attendanceSessions.ts";
import type { GradeResult } from "../data/assessment.ts";
import { errorDetail, logError } from "../data/errors.ts";
import type { Logic } from "../logic.ts";

const sentLabel = (iso: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || "");
  return match
    ? match[3] +
        "/" +
        match[2] +
        "/" +
        match[1] +
        " " +
        match[4] +
        ":" +
        match[5]
    : iso || "";
};

/**
 * The certificate of a student who passed a class: preview, issue (number
 * and date, kept with the grades), PDF and delivery by email / WhatsApp
 * through the same channels as receipts.
 */
export function certificateView(this: Logic, ctx: Record<string, any>) {
  const { cls, course, student, entry } = ctx;
  const result: GradeResult = ctx.result;
  const perms = ctx.perms;
  const locked: string = ctx.locked || "";
  const S = this.state;
  const cert = entry?.cert || null;
  const issued = !!cert?.no;
  const settings = certificateSettings(S.cs);
  const issuer = this.receiptIssuer();
  const gradesKey = cls.id + student.id;

  const doc = (no: string, date: string): CertificateDocument => ({
    number: no,
    date,
    student: { name: student.name, code: student.code },
    course: course.name,
    className: cls.name,
    start: cls.sd || "",
    end: cls.ed || "",
    grade: result.final,
    centre: { name: issuer.name, city: issuer.city, logo: issuer.logo },
    settings,
  });
  const preview = doc(cert?.no || "—", cert?.date || todayInMaputo());

  const file = async () => {
    const current = this.state.grades?.[gradesKey]?.cert;
    if (!current?.no) throw new Error("Certificado ainda não emitido");
    const d = doc(current.no, current.date);
    return { blob: await certificatePdf(d), name: certificateFileName(d) };
  };
  const message = (no: string) =>
    certificateMessage({
      centreName: issuer.name,
      studentName: student.name,
      courseName: course.name,
      certificateNumber: no,
    });

  const issue = () => {
    if (locked) {
      this.say(locked);
      return;
    }
    if (!perms.teach) {
      this.say("Só o Gestor principal e o professor emitem certificados");
      return;
    }
    if (!result.certifiable) {
      this.say("Faltam notas ou o estudante não foi aprovado");
      return;
    }
    if (issued) return;
    const year = todayInMaputo().slice(0, 4);
    const no = nextCertificateNumber(
      Object.values(this.state.grades || {}).map((g: any) => g?.cert),
      year,
    );
    const by =
      this.aData().users.find((u) => u.id === this.state.meU)?.name || "";
    this.setState((st) => {
      const current = (st.grades || {})[gradesKey] || {};
      return {
        grades: {
          ...(st.grades || {}),
          [gradesKey]: {
            ...current,
            cert: { no, date: todayInMaputo(), by },
          },
        },
      };
    });
    this.say("Certificado Nº " + no + " emitido");
  };

  const download = async () => {
    try {
      const { blob, name } = await file();
      saveBlob(blob, name);
      this.say("Certificado Nº " + cert.no + " descarregado em PDF");
    } catch (error) {
      logError("Creating a certificate", error);
      this.say("Não foi possível gerar o certificado. Tente novamente.");
    }
  };

  const recipient = this.receiptSettings().recipient;
  const targets = (channel: ReceiptChannel): string[] =>
    channel === "email"
      ? isEmail(student.email)
        ? [String(student.email).trim()]
        : []
      : whatsappRecipients(recipient, student);

  const share = async () => {
    try {
      const { blob, name } = await file();
      const outcome = await shareReceiptFile(
        blob,
        name,
        targets("whatsapp")[0] || student.phone || "",
        message(cert.no),
      );
      if (outcome === "downloaded")
        this.say(
          "PDF descarregado · anexe-o na conversa do WhatsApp que foi aberta",
        );
    } catch (error) {
      logError("Sharing a certificate", error);
      this.say("Não foi possível partilhar o certificado. Tente novamente.");
    }
  };

  const deliver = async (channel: ReceiptChannel) => {
    const label = channel === "email" ? "email" : "WhatsApp";
    const send = this.props.sendReceipt;
    const to = targets(channel);
    if (locked) return this.say(locked);
    if (!send) return this.say("Envio directo indisponível");
    if (!to.length)
      return this.say(
        channel === "email"
          ? "Certificado não enviado: o estudante não tem email registado"
          : "Certificado não enviado: sem número de WhatsApp válido",
      );
    const busyKey = "cert:" + cert.no + ":" + channel;
    if (this.state.rcBusy?.[busyKey]) return;
    this.setState((st) => ({ rcBusy: { ...st.rcBusy, [busyKey]: true } }));
    const sent: ReceiptDeliveryResult[] = [];
    let failure = "";
    try {
      const { blob, name } = await file();
      const pdf = await blobBase64(blob);
      for (const target of to) {
        try {
          sent.push(
            await send({
              channel,
              kind: "certificate",
              to: target,
              receipt_number: cert.no,
              student_name: student.name,
              centre_name: issuer.name || "",
              file_name: name,
              pdf_base64: pdf,
              message: message(cert.no),
            }),
          );
        } catch (error) {
          logError("Sending a certificate", error);
          failure = errorDetail(error);
        }
      }
    } catch (error) {
      logError("Sending a certificate", error);
      failure = errorDetail(error);
    }
    this.setState((st) => {
      const rcBusy = { ...st.rcBusy };
      delete rcBusy[busyKey];
      // Deliveries are recorded with the grades (Gestor principal, Professor).
      if (!sent.length || !perms.teach) return { rcBusy };
      const current = (st.grades || {})[gradesKey] || {};
      const patch =
        channel === "email"
          ? {
              emailTo: sent.map((r) => r.to).join(", "),
              emailAt: sent.at(-1)!.sent_at,
            }
          : {
              waTo: sent.map((r) => r.to).join(", "),
              waAt: sent.at(-1)!.sent_at,
            };
      return {
        rcBusy,
        grades: {
          ...(st.grades || {}),
          [gradesKey]: { ...current, cert: { ...current.cert, ...patch } },
        },
      };
    });
    this.say(
      sent.length
        ? "Certificado Nº " +
            cert.no +
            " enviado por " +
            label +
            " para " +
            sent.map((r) => r.to).join(", ") +
            (failure ? " · falhou para os restantes" : "")
        : "Não foi possível enviar o certificado por " +
            label +
            (failure ? " · " + failure : ""),
    );
  };

  const channels = this.receiptSettings();
  const delivery = (channel: ReceiptChannel) => {
    const enabled = channel === "email" ? channels.email : channels.whatsapp;
    const to = channel === "email" ? cert?.emailTo : cert?.waTo;
    const at = channel === "email" ? cert?.emailAt : cert?.waAt;
    const list = targets(channel);
    return {
      channel,
      icon: channel === "email" ? "mail" : "chat",
      label: channel === "email" ? "Email" : "WhatsApp",
      sent: !!to,
      detail: to
        ? "Enviado para " + to + " · " + sentLabel(at)
        : locked
          ? locked
          : !enabled
            ? "Envio directo desactivado nas definições"
            : !perms.send
              ? "Envio directo pelo Gestor principal ou Secretaria"
              : list.length
                ? "Para " + list.join(", ")
                : channel === "email"
                  ? "Sem email do estudante"
                  : "Sem número de WhatsApp válido",
      canSend: !locked && issued && enabled && perms.send && list.length > 0,
      busy: !!S.rcBusy?.["cert:" + cert?.no + ":" + channel],
      actionLabel: to ? "Reenviar" : "Enviar",
      onSend: () => deliver(channel),
    };
  };

  return {
    studentName: student.name,
    className: cls.name,
    courseName: course.name,
    doc: preview,
    text: certificateText(preview),
    placeDate: certificatePlaceDate(preview),
    settings,
    issued,
    no: cert?.no || "",
    issuedOn: cert?.date || "",
    certifiable: result.certifiable,
    // A certificate issued before the grades changed and the student no
    // longer passes.
    stale: issued && !result.certifiable,
    canIssue: !locked && !issued && result.certifiable && perms.teach,
    issueHint: !result.certifiable
      ? "Faltam notas: " + (result.missing.join(", ") || "—")
      : locked
        ? locked
        : !perms.teach
          ? "O certificado é emitido pelo Gestor principal ou pelo professor da turma."
          : "Ao emitir é atribuído o número seguinte do ano.",
    deliveries: issued ? [delivery("email"), delivery("whatsapp")] : [],
    onIssue: issue,
    onPdf: download,
    onShare: share,
    onClose: () => this.setState({ certFor: null }),
  };
}
