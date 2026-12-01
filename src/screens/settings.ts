import { isAccessingCentre } from "../admin/centreAccess.ts";
import {
  INPUT_RULES as IR,
  firstError,
  numberError,
  parseNumber,
  textError,
} from "../data/inputRules.ts";
import type { Logic } from "../logic.ts";
import { tuitionRules } from "../data/tuition.ts";
import {
  EMPTY_CREDENTIALS,
  isEmail,
  whatsappNumber,
} from "../data/receiptDelivery.ts";
import type { ReceiptChannel } from "../data/receiptDelivery.ts";

/**
 * Settings screen (users, roles, teachers) and the administration dialogs
 * (invite, user detail, removal, teacher classes, catalogue). Centres, the
 * audit trail and sign-ins live in the platform administration area
 * (/administrator).
 *
 * Only the Gestor principal of a centre invites and manages its members, and
 * never grants or removes the Gestor principal role itself: platform
 * administrators choose it.
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function settingsView(this: Logic, ctx: Record<string, any>) {
  const {
    AD,
    D,
    LV,
    ME,
    MODS,
    S,
    USt,
    aBump,
    availableProfessors,
    curS,
    me,
    profT,
    rCol,
    roleOf,
    tn,
    tnBy,
  } = ctx;

  const tnLabel = (sl) => {
    const t = tnBy(sl);
    const city = t?.city;
    return city
      ? city.split(" · ")[0] +
          (city.includes("·") ? " · " + city.split(" · ")[1] : "")
      : t?.name || sl || "—";
  };
  const activeT = D.tenants.filter((t) => t.status !== "archived");
  const meRecord = AD.users.find((u) => u.id === S.meU);
  // Centres where the signed-in user is the Gestor principal.
  const managed = activeT
    .map((t) => t.slug)
    .filter(
      (slug) =>
        meRecord?.cen?.[slug] === "gestor" ||
        // A platform administrator accessing the centre acts as its manager.
        isAccessingCentre(slug),
    );
  const canManage = managed.includes(curS);
  const inviteCentres = activeT.filter((t) => managed.includes(t.slug));
  const memberRoles = AD.roles.filter((r) => r.id !== "gestor");
  const ST =
    S.setTab === "perms"
      ? "roles"
      : ["users", "roles", "profs", "catalog", "enrolment"].includes(S.setTab)
        ? S.setTab
        : "users";
  const setTabs = [
    ["users", "Utilizadores", "group"],
    ["roles", "Papéis e permissões", "admin_panel_settings"],
    ["profs", "Professores e turmas", "co_present"],
    ["catalog", "Cursos e salas", "menu_book"],
    ["enrolment", "Matrícula", "how_to_reg"],
  ].map(([id, label, icon]) => ({
    label,
    icon,
    onClick: () => this.setState({ setTab: id }),
    bg: ST === id ? "#fff" : "transparent",
    fg: ST === id ? "#1F1A1C" : "#6E6668",
    sh: ST === id ? "0 1px 3px rgba(31,26,28,.12)" : "none",
  }));
  // users
  const sUq = (S.sUq || "").trim().toLowerCase(),
    sUr = S.sUr || "all",
    sUs = S.sUs || "all",
    sUc = S.sUc || "cur";
  const uIn = (u) => (sUc === "all" ? true : !!u.cen[curS]),
    // The role shown: this centre's, else another centre's; null = no access.
    uRole = (u) => u.cen[curS] || Object.values(u.cen)[0] || null;
  const uBase = AD.users.filter(
    (u) =>
      uIn(u) &&
      (!sUq || (u.name + " " + u.email).toLowerCase().includes(sUq)) &&
      (sUr === "all" || uRole(u) === sUr),
  );
  const users = uBase
    .filter((u) => sUs === "all" || u.status === sUs)
    .map((u) => {
      const roleId = uRole(u),
        r = roleId
          ? roleOf(roleId)
          : {
              name: "Sem acesso",
              desc: "Não tem papel em nenhum centro",
              c: -1,
            },
        a = this.av(u.name),
        pc = roleId ? rCol(r) : ["#F4F0F1", "#6E6668"],
        ts = profT(u.id),
        nc = Object.keys(u.cen).length;
      return {
        google: true,
        name: u.name,
        email: u.email,
        photo: u.picture || null,
        ini: this.ini(u.name),
        avBg: a[0],
        avFg: a[1],
        role: r.name,
        rBg: pc[0],
        rFg: pc[1],
        access: ts.length
          ? ts
              .slice(0, 2)
              .map((t) => t.name + " · " + t.time.slice(0, 5))
              .concat(ts.length > 2 ? ["+" + (ts.length - 2) + " turmas"] : [])
          : [r.desc],
        cen: nc + (nc === 1 ? " centro" : " centros"),
        last: u.last,
        stL: USt[u.status][0],
        stBg: USt[u.status][1],
        stFg: USt[u.status][2],
        op: u.status === "suspended" ? ".6" : "1",
        onEdit: () => this.setState({ uDet: u.id }),
        canRemove:
          canManage &&
          !!u.cen[curS] &&
          u.cen[curS] !== "gestor" &&
          u.id !== S.meU,
        onRemove: (event) => {
          event.stopPropagation();
          this.setState({ rmUser: u.id });
        },
      };
    });
  const sUsTabs = [
    ["all", "Todos"],
    ["active", "Activos"],
    ["suspended", "Suspensos"],
  ].map(([id, label]) => ({
    label,
    n: uBase.filter((u) => id === "all" || u.status === id).length,
    onClick: () => this.setState({ sUs: id }),
    bg: sUs === id ? "#FDECEF" : "transparent",
    fg: sUs === id ? "#B50F35" : "#6E6668",
  }));
  const invList = AD.invites
    .filter((v) => sUc === "all" || v.centre === curS)
    .map((v) => {
      const r = roleOf(v.role),
        pc = rCol(r);
      return {
        email: v.email,
        name: v.name || "Nome por definir",
        role: r.name,
        rBg: pc[0],
        rFg: pc[1],
        sent: "Enviado a " + v.sent + " · expira em 7 dias",
        centre: tnLabel(v.centre),
        canManage: managed.includes(v.centre) && v.role !== "gestor",
        onResend: () => {
          v.sent = "01 Out 2026";
          aBump("Convite reenviado para " + v.email);
        },
        onCopy: async () => {
          try {
            await navigator.clipboard.writeText(
              new URL(
                "/convite/" + encodeURIComponent(v.id),
                window.location.origin,
              ).href,
            );
            this.say("Link de convite copiado");
          } catch {
            this.say("Não foi possível copiar o link de convite");
          }
        },
        onRevoke: () => {
          AD.invites.splice(AD.invites.indexOf(v), 1);
          aBump("Convite revogado");
        },
      };
    });
  // invite / create
  const INV0 = {
    email: "",
    name: "",
    role: "professor",
    cens: { [curS]: true },
    turmas: {},
  };
  const iv = S.inv || INV0,
    ivSet = (k) => (e) => {
      const v =
        e.target.type === "checkbox" ? e.target.checked : e.target.value;
      this.setState((st) => ({ inv: { ...(st.inv || INV0), [k]: v } }));
    };
  const emRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const ivEmails = iv.email
    .split(/[,;\s]+/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  const ivBad = ivEmails.filter((x) => !emRe.test(x)),
    ivDup = ivEmails.filter(
      (x) =>
        AD.users.some((u) => u.email.toLowerCase() === x) ||
        AD.invites.some((v) => v.email.toLowerCase() === x),
    );
  const ivLong = ivEmails.filter((x) => textError("Email", x, IR.userEmail));
  const ivErr = !ivEmails.length
    ? ""
    : ivBad.length || ivLong.length
      ? "Email inválido: " + [...new Set([...ivBad, ...ivLong])].join(", ")
      : ivDup.length
        ? "Já tem acesso ou convite pendente: " + ivDup.join(", ")
        : "";
  const ivCens = inviteCentres.map((t) => ({
    label: t.city || t.name || t.slug,
    slug: t.slug,
    onClick: () =>
      this.setState((st) => {
        const c = { ...(st.inv || INV0).cens };
        if (c[t.slug]) delete c[t.slug];
        else c[t.slug] = true;
        return { inv: { ...(st.inv || INV0), cens: c } };
      }),
    ...this.sel(!!iv.cens[t.slug]),
  }));
  const ivTurmas =
    iv.role === "professor"
      ? D.turmas
          .filter((t) => !S.cancelledT[t.id])
          .map((t) => ({
            label: t.name + " · " + t.time.slice(0, 5),
            sub:
              t.prof === "Sem professor"
                ? "Sem professor"
                : "Actual: " + t.prof,
            onClick: () =>
              this.setState((st) => {
                const x = { ...(st.inv || INV0).turmas };
                if (x[t.id]) delete x[t.id];
                else x[t.id] = true;
                return { inv: { ...(st.inv || INV0), turmas: x } };
              }),
            ...this.sel(!!iv.turmas[t.id]),
          }))
      : [];
  const saveInv = () => {
    if (!ivEmails.length) {
      this.say("Indique o email");
      return;
    }
    if (ivErr) {
      this.say(ivErr);
      return;
    }
    const cs = inviteCentres.filter((t) => iv.cens[t.slug]).map((t) => t.slug);
    if (!cs.length) {
      this.say("Escolha pelo menos um centro");
      return;
    }
    if (iv.role === "gestor") {
      this.say("O Gestor principal é escolhido na administração da plataforma");
      return;
    }
    const ivFieldError = textError("Nome", iv.name, IR.invitationName);
    if (ivFieldError) {
      this.say(ivFieldError);
      return;
    }
    ivEmails.forEach((em) =>
      cs.forEach((c) =>
        AD.invites.unshift({
          id: "i" + Date.now() + Math.random().toString(36).slice(2, 6),
          email: em,
          name: ivEmails.length === 1 ? iv.name.trim() : "",
          role: iv.role,
          centre: c,
          sent: "01 Out 2026",
          by: ME,
        }),
      ),
    );
    this.setState({ inv: null, sUs: "all" });
    aBump(
      ivEmails.length === 1
        ? "Convite enviado para " + ivEmails[0]
        : ivEmails.length + " convites enviados",
    );
  };
  // user detail
  const uD = S.uDet && AD.users.find((u) => u.id === S.uDet);
  let ud = {};
  if (uD) {
    const a = this.av(uD.name),
      ts = profT(uD.id),
      self = uD.id === S.meU;
    ud = {
      name: uD.name,
      email: uD.email,
      photo: uD.picture || (uD.id === S.meU ? me.photo : null),
      phone: uD.phone || "—",
      ini: this.ini(uD.name),
      avBg: a[0],
      avFg: a[1],
      last: uD.last,
      stL: USt[uD.status][0],
      stBg: USt[uD.status][1],
      stFg: USt[uD.status][2],
      mfaL: "Gerida pela Google",
      mfaFg: "#1E6B43",
      self,
      // Only the Gestor principal manages members, never another manager.
      notSelf: !self && canManage && !Object.values(uD.cen).includes("gestor"),
      // Centres the user belongs to or the signed-in user manages. The
      // Gestor principal role is shown but never edited here.
      cens: activeT
        .filter((t) => uD.cen[t.slug] || managed.includes(t.slug))
        .map((t) => ({
          name: t.city,
          slug: t.slug,
          val: uD.cen[t.slug] || "",
          locked:
            self || !managed.includes(t.slug) || uD.cen[t.slug] === "gestor",
          valLabel: uD.cen[t.slug] ? roleOf(uD.cen[t.slug]).name : "Sem acesso",
          onChange: (e) => {
            const v = e.target.value;
            if (v === "gestor" || uD.cen[t.slug] === "gestor") return;
            if (v) uD.cen[t.slug] = v;
            else delete uD.cen[t.slug];
            aBump("Acesso actualizado");
          },
        })),
      roleOpts: memberRoles.map((r) => ({ id: r.id, name: r.name })),
      turmas: ts.map((t) => ({ label: t.name + " · " + t.time.slice(0, 5) })),
      hasTurmas: ts.length > 0,
      isProfLike:
        ts.length > 0 ||
        Object.values(uD.cen).some(
          (role) => role === "professor" || role === "gestor",
        ),
      suspL:
        uD.status === "suspended"
          ? "Reactivar utilizador"
          : "Suspender utilizador",
      suspIcon: uD.status === "suspended" ? "person_check" : "person_off",
      onSusp: () => {
        const was = uD.status;
        uD.status = was === "suspended" ? "active" : "suspended";
        aBump(
          was === "suspended"
            ? "Utilizador reactivado"
            : "Utilizador suspenso · sessões terminadas",
        );
      },
      canRemove: canManage && !!uD.cen[curS] && uD.cen[curS] !== "gestor",
      onRemove: () => this.setState({ rmUser: uD.id }),
      onProfile: () => this.setState({ uDet: null, pfU: uD.id }),
      onTurmas: () =>
        this.setState({
          uDet: null,
          tAs: {
            id: uD.id,
            name: uD.name,
            sel: Object.fromEntries(ts.map((t) => [t.id, true])),
          },
        }),
    };
  }
  // remove a user from the current centre (asks first)
  const rmU =
    S.rmUser &&
    canManage &&
    AD.users.find(
      (u) => u.id === S.rmUser && u.id !== S.meU && u.cen[curS] !== "gestor",
    );
  const rmTurmas = rmU ? profT(rmU.id) : [];
  const rm = rmU
    ? {
        name: rmU.name,
        email: rmU.email,
        role: roleOf(rmU.cen[curS]).name,
        centre: tn.name + " · " + tn.city,
        otherCentres: Object.keys(rmU.cen).filter((slug) => slug !== curS)
          .length,
        turmas: rmTurmas.map((t) => t.name + " · " + t.time.slice(0, 5)),
        cancel: () => this.setState({ rmUser: null }),
        confirm: () => {
          if (!rmU.cen[curS]) return this.setState({ rmUser: null });
          delete rmU.cen[curS];
          // Their current classes in this centre are released (archived
          // classes keep the teacher as history).
          for (const turma of rmTurmas) {
            turma.prof = "Sem professor";
            turma.profId = "";
          }
          this.setState({
            rmUser: null,
            uDet: S.uDet === rmU.id ? null : S.uDet,
          });
          const freed = rmTurmas.length;
          aBump(
            rmU.name +
              " foi removido de " +
              tn.name +
              (freed
                ? freed === 1
                  ? " · 1 turma ficou sem professor"
                  : " · " + freed + " turmas ficaram sem professor"
                : ""),
          );
        },
      }
    : null;
  // roles
  const roleCards = AD.roles.map((r) => {
    const pc = rCol(r),
      n = AD.users.filter((u) => Object.values(u.cen).includes(r.id)).length;
    return {
      name: r.name,
      desc: r.desc,
      bg: pc[0],
      fg: pc[1],
      n: n + (n === 1 ? " utilizador" : " utilizadores"),
      locked: r.id === "gestor",
      system: r.system,
      custom: !r.system,
    };
  });
  const roleCols =
    "minmax(193px,2fr) repeat(" + AD.roles.length + ",minmax(123px,1fr))";
  const permRows = MODS.map(([m, label]) => ({
    label,
    cells: AD.roles.map((r) => {
      const v = r.perms[m] || "none";
      return {
        v,
        t: LV[v][0],
        bg: LV[v][1],
        fg: LV[v][2],
        locked: true,
      };
    }),
  }));
  // profs
  const profRows = availableProfessors.map((u) => {
    const ts = profT(u.id),
      nm = u.name,
      a = this.av(nm);
    return {
      name: nm,
      email: u.email,
      ini: this.ini(nm),
      avBg: a[0],
      avFg: a[1],
      nT: ts.length + (ts.length === 1 ? " turma" : " turmas"),
      nS: ts.reduce((x, t) => x + t.n, 0) + " estudantes",
      none: !ts.length,
      turmas: ts.map((t) => ({
        label: t.name,
        sub: t.days + " · " + t.time.slice(0, 5),
        onRemove: () => {
          t.prof = "Sem professor";
          t.profId = "";
          aBump(t.name + " sem professor atribuído");
        },
      })),
      onAssign: () =>
        this.setState({
          tAs: {
            id: u.id,
            name: nm,
            sel: Object.fromEntries(ts.map((t) => [t.id, true])),
          },
        }),
    };
  });
  const freeT = D.turmas
    .filter((t) => !S.cancelledT[t.id] && t.prof === "Sem professor")
    .map((t) => ({
      label: t.name + " · " + t.time.slice(0, 5),
      sub: t.days + " · " + t.room,
      profs: availableProfessors,
      onPick: (e) => {
        const user = availableProfessors.find(
          (candidate) => candidate.id === e.target.value,
        );
        if (!user) return;
        t.prof = user.name;
        t.profId = user.id;
        aBump(user.name + " atribuído a " + t.name);
      },
    }));
  const ta = S.tAs || {};
  const taRows = S.tAs
    ? D.turmas
        .filter((t) => !S.cancelledT[t.id])
        .map((t) => {
          const on = !!ta.sel[t.id];
          return {
            label: t.name + " · " + t.time.slice(0, 5),
            sub: t.days + " · " + t.room + " · " + t.n + " alunos",
            cur:
              t.profId === ta.id
                ? "Atribuída"
                : t.prof === "Sem professor"
                  ? "Sem professor"
                  : "Actual: " + t.prof,
            warn: on && t.profId !== ta.id && t.prof !== "Sem professor",
            onClick: () =>
              this.setState((st) => {
                const sel = { ...st.tAs.sel };
                if (sel[t.id]) delete sel[t.id];
                else sel[t.id] = true;
                return { tAs: { ...st.tAs, sel } };
              }),
            bd: on ? "#D9123F" : "#E3DCDE",
            bg: on ? "#FDECEF" : "#fff",
            ck: on ? "check_box" : "check_box_outline_blank",
            ckFg: on ? "#D9123F" : "#B5ABAE",
          };
        })
    : [];
  const saveTa = () => {
    let n = 0;
    D.turmas.forEach((t) => {
      if (S.cancelledT[t.id]) return;
      const on = !!ta.sel[t.id];
      if (on && t.profId !== ta.id) {
        t.prof = ta.name;
        t.profId = ta.id;
        n++;
      } else if (!on && t.profId === ta.id) {
        t.prof = "Sem professor";
        t.profId = "";
        n++;
      }
    });
    this.setState({ tAs: null });
    aBump(
      n
        ? n + (n === 1 ? " alteração guardada" : " alterações guardadas")
        : "Sem alterações",
    );
  };
  const catalogForm = S.catalogForm;
  const saveCatalog = () => {
    const form = this.state.catalogForm;
    if (!form || form.centre !== curS) return;
    const isCourse = form.kind === "course";
    const name = form.name.trim();
    const error = isCourse
      ? firstError(
          textError("Nome do curso", name, IR.courseName),
          numberError("Propina mensal", form.price, IR.coursePrice),
          numberError("Duração (meses)", form.months, IR.courseMonths),
          textError("Níveis", form.levels, IR.courseLevels),
        )
      : firstError(
          textError("Nome da sala", name, IR.roomName),
          numberError("Capacidade", form.capacity, IR.roomCapacity),
        );
    if (error) {
      this.say(error);
      return;
    }
    const collection = isCourse ? D.courses : D.rooms;
    if (
      collection.some(
        (item) =>
          item.id !== form.id && item.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      this.say(
        isCourse
          ? "Este curso já existe no centro"
          : "Esta sala já existe no centro",
      );
      return;
    }
    const current = collection.find((item) => item.id === form.id);
    if (form.id && !current) return;
    // The tuition is the course's monthly price, charged for each month of
    // the classes (see data/tuition.ts).
    const price = isCourse ? parseNumber(form.price) : 0;
    const months = isCourse ? parseNumber(form.months) : 0;
    const durationLabel = months + (months === 1 ? " mês" : " meses");
    const capacity = isCourse ? 0 : parseNumber(form.capacity);
    if (
      !isCourse &&
      D.turmas.some(
        (turma) => turma.room === current?.name && turma.n > capacity,
      )
    ) {
      this.say("A capacidade não pode ser inferior aos alunos inscritos");
      return;
    }
    if (current) {
      if (!isCourse) {
        [...D.turmas, ...(D.pastTurmas || [])].forEach((turma) => {
          if (turma.room === current.name) {
            turma.room = name;
            turma.cap = capacity;
          }
        });
        current.capacity = capacity;
      }
      current.name = name;
      if (isCourse) {
        current.levels = form.levels.trim();
        current.price = price;
        current.months = months;
        current.unit = "/mês";
        current.dur = durationLabel;
      }
    } else {
      const id =
        (isCourse ? "c" : "room") +
        crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      if (isCourse)
        D.courses.push({
          id,
          name,
          price,
          months,
          unit: "/mês",
          levels: form.levels.trim(),
          dur: durationLabel,
          icon: "school",
        });
      else D.rooms.push({ id, name, capacity });
    }
    this.setState({ catalogForm: null });
    aBump(isCourse ? "Curso guardado" : "Sala guardada");
  };
  return {
    setTabs,
    setUsers: ST === "users",
    setRoles: ST === "roles",
    setProfs: ST === "profs",
    setCatalog: ST === "catalog",
    setEnrolment: ST === "enrolment",
    // Centre settings (Gestor principal): the enrolment wizard's capture of
    // the identity document and the student's photo.
    enrolCapture: this.documentCaptureEnabled(),
    enrolCanEdit: canManage,
    enrolCentre: tnLabel(curS),
    toggleEnrolCapture: () => {
      if (!canManage) return;
      const on = !this.documentCaptureEnabled();
      this.setState(
        (st) => ({ cs: { ...(st.cs || {}), documentCapture: on } }),
        () => this.persistChanges(),
      );
      this.say(
        on
          ? "Captura de documento e fotografia activada"
          : "Captura de documento e fotografia desactivada · a matrícula começa pelos dados pessoais",
      );
    },
    // Centre settings (Gestor principal): direct delivery of receipts by
    // email (Resend) and WhatsApp (Twilio) and the providers' credentials.
    rds: receiptDeliverySettings.call(this, canManage, tnLabel(curS)),
    // Centre settings (Gestor principal): tuition rules and fines.
    ts: tuitionSettings.call(this, canManage, tnLabel(curS)),
    users,
    sUsTabs,
    usersEmpty: !users.length,
    sUrV: sUr,
    sUcV: sUc,
    invList,
    hasInv: invList.length > 0,
    invN:
      invList.length +
      (invList.length === 1 ? " convite pendente" : " convites pendentes"),
    canInvite: canManage,
    inviteRoleOpts: memberRoles.map((r) => ({ id: r.id, name: r.name })),
    invite: () =>
      canManage && this.setState({ inv: { ...INV0, cens: { [curS]: true } } }),
    iv: {
      ...iv,
      isInvite: true,
      isProf: iv.role === "professor",
      err: ivErr,
      hasErr: !!ivErr,
      cta:
        ivEmails.length > 1
          ? "Enviar " + ivEmails.length + " convites"
          : "Enviar convite",
      roleDesc: roleOf(iv.role).desc,
    },
    ivCens,
    ivTurmas,
    onIvEmail: ivSet("email"),
    onIvName: ivSet("name"),
    onIvPhone: ivSet("phone"),
    onIvRole: ivSet("role"),
    saveInv,
    udOpen: !!uD,
    ud,
    rmOpen: !!rm,
    rm,
    roleCards,
    roleCols,
    permRows,
    profRows,
    freeT,
    hasFreeT: freeT.length > 0,
    taName: ta.name || "",
    taRows,
    taN: Object.keys(ta.sel || {}).length + " turmas seleccionadas",
    saveTa,
    catalogOpen: !!catalogForm && catalogForm.centre === curS,
    catalogIsCourse: catalogForm?.kind === "course",
    catalogEditing: !!catalogForm?.id,
    catalogForm: catalogForm || {},
    saveCatalog,
  };
}

/** View model of the "Propinas e multas" card in Definições → Matrícula. */
function tuitionSettings(this: Logic, canEdit: boolean, centre: string) {
  const r = tuitionRules(this.state.cs);
  const save = (patch: Record<string, unknown>, message: string) => {
    if (!canEdit) return;
    this.setState(
      (st) => ({ cs: { ...(st.cs || {}), ...patch } }),
      () => this.persistChanges(),
    );
    this.say(message);
  };
  const NUMBERS = {
    tuitionDueDay: ["Dia limite de pagamento", IR.tuitionDueDay],
    tuitionCutoffDay: ["Meio do mês", IR.tuitionCutoffDay],
    finePercent: ["Multa", IR.finePercent],
    fineAfterDays: ["Dias após o limite", IR.fineAfterDays],
  } as const;
  const day = (n: number) => "dia " + n;
  const rule = (
    id: string,
    key: string,
    on: boolean,
    icon: string,
    title: string,
    sub: string,
  ) => ({
    id,
    on,
    icon,
    title,
    sub,
    toggle: () =>
      save(
        { [key]: !on },
        title + (on ? " · regra desactivada" : " · regra activada"),
      ),
  });
  const pct = String(r.finePercent).replace(".", ",");
  return {
    canEdit,
    centre,
    dueDay: r.dueDay,
    cutoffDay: r.cutoffDay,
    rules: [
      rule(
        "before",
        "tuitionSkipBeforeEnrolment",
        r.skipBeforeEnrolment,
        "event_busy",
        "Inscrição a meio do curso",
        r.skipBeforeEnrolment
          ? "Os meses anteriores à inscrição não são cobrados."
          : "Desactivada · o estudante paga todos os meses da turma, mesmo os anteriores à inscrição.",
      ),
      rule(
        "late-start",
        "tuitionSkipLateStartMonth",
        r.skipLateStartMonth,
        "event_upcoming",
        "Inscrição depois do meio do mês",
        r.skipLateStartMonth
          ? "Quem se inscreve (ou começa as aulas) depois do " +
              day(r.cutoffDay) +
              " não paga a propina desse mês."
          : "Desactivada · o mês da inscrição é sempre cobrado.",
      ),
      rule(
        "early-end",
        "tuitionSkipEarlyEndMonth",
        r.skipEarlyEndMonth,
        "event_available",
        "Curso termina antes do meio do mês",
        r.skipEarlyEndMonth
          ? "Se a turma termina antes do " +
              day(r.cutoffDay) +
              ", a propina desse mês não é cobrada."
          : "Desactivada · o mês em que a turma termina é sempre cobrado.",
      ),
    ],
    finesOn: r.finesEnabled,
    finePercent: r.finePercent,
    fineAfterDays: r.fineAfterDays,
    finesSub: r.finesEnabled
      ? "Activa · " +
        pct +
        "% da propina, a partir de " +
        (r.fineAfterDays === 0
          ? "o dia seguinte ao limite de pagamento"
          : r.fineAfterDays +
            (r.fineAfterDays === 1 ? " dia" : " dias") +
            " depois do limite de pagamento") +
        "."
      : "Desactivada · as propinas em atraso não têm multa.",
    toggleFines: () =>
      save(
        { finesEnabled: !r.finesEnabled },
        r.finesEnabled ? "Multas desactivadas" : "Multas activadas",
      ),
    saveNumber: (key: keyof typeof NUMBERS, raw: string) => {
      const [label, ruleOf] = NUMBERS[key];
      const error = numberError(label, raw, ruleOf);
      if (error) {
        this.say(error);
        return false;
      }
      save({ [key]: parseNumber(raw) }, label + " actualizado");
      return true;
    },
  };
}

/** View model of the "Recibos" card in Definições → Matrícula. */
function receiptDeliverySettings(
  this: Logic,
  canEdit: boolean,
  centre: string,
) {
  const S = this.state;
  const cs = S.cs || {};
  const creds = S.msgCreds || null;
  const save = (patch: Record<string, unknown>, message?: string) => {
    if (!canEdit) return;
    this.setState(
      (st) => ({ cs: { ...(st.cs || {}), ...patch } }),
      () => this.persistChanges(),
    );
    if (message) this.say(message);
  };
  const ready = (channel: ReceiptChannel) => {
    const c = creds || EMPTY_CREDENTIALS;
    return channel === "email"
      ? !c.resend.configured
        ? "Configure primeiro a API key do Resend"
        : !isEmail(cs.receiptEmailFrom)
          ? "Indique primeiro o email remetente (domínio verificado no Resend)"
          : ""
      : !c.twilio.configured
        ? "Configure primeiro as credenciais do Twilio"
        : !whatsappNumber(cs.receiptWhatsappFrom)
          ? "Indique primeiro o número WhatsApp remetente do Twilio"
          : "";
  };
  return {
    canEdit,
    centre,
    email: cs.receiptEmail === true,
    emailFrom: cs.receiptEmailFrom || "",
    whatsapp: cs.receiptWhatsapp === true,
    whatsappFrom: cs.receiptWhatsappFrom || "",
    recipient: cs.receiptRecipient || "guardian",
    creds,
    credsError: S.msgCredsError || "",
    loadCreds: () => this.loadMessagingCredentials(),
    toggle: (channel: ReceiptChannel) => {
      const key = channel === "email" ? "receiptEmail" : "receiptWhatsapp";
      const on = cs[key] !== true;
      const name = channel === "email" ? "email" : "WhatsApp";
      if (on) {
        const missing = ready(channel);
        if (missing) {
          this.say(missing);
          return;
        }
      }
      save(
        { [key]: on },
        on
          ? "Envio directo de recibos por " + name + " activado"
          : "Envio directo de recibos por " + name + " desactivado",
      );
    },
    saveSender: (channel: ReceiptChannel, raw: string) => {
      const value = raw.trim();
      if (channel === "email") {
        if (value && !isEmail(value)) {
          this.say("Email remetente inválido");
          return false;
        }
        if (value === (cs.receiptEmailFrom || "")) return true;
        save(
          {
            receiptEmailFrom: value,
            ...(value ? {} : { receiptEmail: false }),
          },
          "Email remetente guardado",
        );
        return true;
      }
      const number = value ? whatsappNumber(value) : "";
      if (value && !number) {
        this.say("Número WhatsApp inválido · use o formato +258 84 000 0000");
        return false;
      }
      if (number === (cs.receiptWhatsappFrom || "")) return true;
      save(
        {
          receiptWhatsappFrom: number,
          ...(number ? {} : { receiptWhatsapp: false }),
        },
        "Número WhatsApp remetente guardado",
      );
      return true;
    },
    setRecipient: (value: string) =>
      save({ receiptRecipient: value }, "Destinatário dos recibos actualizado"),
    saveCreds: (provider: string, values: Record<string, string> | null) =>
      this.saveMessagingCredentials(provider, values),
  };
}
