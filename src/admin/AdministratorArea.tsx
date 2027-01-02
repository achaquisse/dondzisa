import { useEffect, useState } from "react";
import type {
  ButtonHTMLAttributes,
  ChangeEvent,
  FormEvent,
  ReactNode,
} from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { fetchSelf, toApiError } from "../data/api.ts";
import { CENTRE_PLANS } from "../data/fieldRules.ts";
import {
  INPUT_RULES as IR,
  firstError,
  phoneError,
  taxIdError,
  textError,
} from "../data/inputRules.ts";
import { EMAIL_PATTERN, MAX_CENTRE_MANAGERS } from "../data/administration.ts";
import { ADMIN_PATH, adminTabFromPath } from "../router/paths.ts";
import type { AdminTab } from "../router/paths.ts";
import { APP_NAME, BrandMark } from "../components/BrandLogo.tsx";
import { StatusScreen } from "../components/StatusScreen.tsx";
import {
  Credentials,
  SenderField,
} from "../components/ReceiptDeliverySettings.tsx";
import { isEmail, whatsappNumber } from "../data/receiptDelivery.ts";
import { instantDayLabel } from "../data/intl.ts";
import {
  createCentre,
  emailManager,
  fetchAdminCentres,
  fetchReceiptDelivery,
  saveCentreCredentials,
  saveReceiptSenders,
  fetchAuditPage,
  fetchSignInsPage,
  setCentreStatus,
  slugify,
  updateCentre,
} from "./adminApi.ts";
import type {
  AdminCentre,
  CentreInput,
  CentreManager,
  ReceiptDeliveryAdmin,
} from "./adminApi.ts";
import { enterCentre, leaveCentre } from "./centreAccess.ts";
import { tabRow } from "../components/tabRow.ts";

/**
 * Platform administration (/administrator): centres and their Gestores
 * principais, the audit trail and the sign-ins of every centre. Only the
 * whitelisted platform administrators get in; the API enforces the same.
 */
export function AdministratorArea({ onSignOut }: { onSignOut: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const self = useQuery({
    queryKey: ["admin-self"],
    queryFn: fetchSelf,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const tab = adminTabFromPath(pathname);

  if (self.isPending) return <StatusScreen message="A carregar…" />;
  if (self.isError)
    return (
      <StatusScreen
        role="alert"
        message="Não foi possível carregar os dados."
        action="Tentar novamente"
        onAction={() => void self.refetch()}
      />
    );

  const me = self.data;
  const hasCentres = me.centres.length > 0;
  const signOut = () => {
    try {
      localStorage.removeItem("omni_auth_v1");
    } catch {}
    onSignOut();
  };

  if (!me.admin)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f4f2f2] p-6 text-center text-sm text-[#1f1a1c]">
        <Icon name="lock" className="text-[35px] text-[#b50f35]" />
        <h1 className="text-xl font-semibold">Sem acesso à administração</h1>
        <p className="max-w-md text-[#6e6668]">
          A conta {me.email} não está na lista de administradores da plataforma.
        </p>
        <div className="flex gap-2">
          {hasCentres ? (
            <PrimaryButton onClick={() => navigate("/dashboard")}>
              Ir para a aplicação
            </PrimaryButton>
          ) : null}
          <SecondaryButton onClick={signOut}>Terminar sessão</SecondaryButton>
        </div>
      </div>
    );

  if (!tab) return <Navigate to={ADMIN_PATH} replace />;

  const tabs: [AdminTab, string, string][] = [
    ["centres", "Centros", "domain"],
    ["audit", "Auditoria", "manage_search"],
    ["sign-ins", "Inícios de sessão", "login"],
  ];

  return (
    <div className="app-shell flex min-h-screen flex-col text-sm tabular-nums">
      <div aria-hidden="true" className="app-bg">
        <span className="app-orb app-orb-a" />
        <span className="app-orb app-orb-b" />
      </div>
      <div className="topnav-wrap">
        <div className="topnav">
          <span className="topnav-brand">
            <BrandMark size={34} />
            <span className="topnav-brand-name">{APP_NAME}</span>
          </span>
          <span className="admin-badge">
            <Icon name="shield_person" />
            Administração
          </span>
          <div className="topnav-spacer" />
          {hasCentres ? (
            <button
              className="admin-link"
              onClick={() => navigate("/dashboard")}
            >
              <Icon name="arrow_back" />
              <span>Ir para a aplicação</span>
            </button>
          ) : null}
          <span className="admin-user" title={me.email}>
            {me.name || me.email}
          </span>
          <button
            className="admin-link"
            onClick={signOut}
            aria-label="Terminar sessão"
            title="Terminar sessão"
          >
            <Icon name="logout" />
          </button>
        </div>
      </div>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1190px] flex-col gap-5 px-[clamp(14px,3vw,28px)] pt-[5px] pb-[clamp(21px,4vw,42px)]">
          <header className="page-header">
            <h1 className="page-title">Administração da plataforma</h1>
            <div className="page-subtitle">
              Centros, gestores principais, auditoria e inícios de sessão de
              todos os centros
            </div>
          </header>
          <nav ref={tabRow} className="admin-tabs" aria-label="Administração">
            {tabs.map(([id, label, icon]) => (
              <button
                key={id}
                className={"admin-tab" + (tab === id ? " admin-tab-on" : "")}
                aria-current={tab === id ? "page" : undefined}
                onClick={() =>
                  navigate(
                    id === "centres" ? ADMIN_PATH : `${ADMIN_PATH}/${id}`,
                  )
                }
              >
                <Icon name={icon} />
                {label}
              </button>
            ))}
          </nav>
          {tab === "centres" ? <CentresTab me={me} /> : null}
          {tab === "audit" ? <AuditTab /> : null}
          {tab === "sign-ins" ? <SignInsTab /> : null}
        </div>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={"admin-icon " + className}>
      {name}
    </span>
  );
}

function PrimaryButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="admin-btn admin-btn-primary" {...props}>
      {children}
    </button>
  );
}

function SecondaryButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="admin-btn" {...props}>
      {children}
    </button>
  );
}

function Notice({
  tone,
  children,
}: {
  tone: "error" | "ok";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={"admin-notice admin-notice-" + tone}
    >
      {children}
    </div>
  );
}

const errorMessage = (error: unknown) => {
  const problem = toApiError(error);
  if (problem.status === 409) return "Já existe um centro com este ID.";
  if (problem.status === 403) return "Não tem permissão para esta operação.";
  return problem.message || "Não foi possível guardar.";
};

function Pager({
  offset,
  limit,
  total,
  onOffset,
}: {
  offset: number;
  limit: number;
  total: number;
  onOffset: (offset: number) => void;
}) {
  const last = Math.min(total, offset + limit);
  return (
    <div className="admin-pager">
      <span>
        {total ? `${offset + 1}–${last} de ${total}` : "0 resultados"}
      </span>
      <SecondaryButton
        disabled={offset === 0}
        onClick={() => onOffset(Math.max(0, offset - limit))}
        aria-label="Página anterior"
      >
        <Icon name="chevron_left" />
      </SecondaryButton>
      <SecondaryButton
        disabled={last >= total}
        onClick={() => onOffset(offset + limit)}
        aria-label="Página seguinte"
      >
        <Icon name="chevron_right" />
      </SecondaryButton>
    </div>
  );
}

const pad = (value: number) => String(value).padStart(2, "0");

function dateTime(value: unknown) {
  const text = String(value ?? "");
  // Audit times are local wall-clock times without a zone.
  const local = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(text);
  if (local && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(text))
    return `${local[3]}/${local[2]}/${local[1]} ${local[4]}:${local[5]}`;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "—";
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// ---------------------------------------------------------------------------
// Centres
// ---------------------------------------------------------------------------

type CentreForm = {
  mode: "new" | "edit";
  centre?: AdminCentre;
  id: string;
  idTouched: boolean;
  name: string;
  city: string;
  plan: string;
  address: string;
  taxId: string;
  phone: string;
  email: string;
  /** The centre's current Gestores principais that stay. */
  managers: CentreManager[];
  /** Rows for the Gestores principais to add. */
  added: { email: string; name: string }[];
};

const NO_MANAGER = { email: "", name: "" };

const EMPTY_FORM: CentreForm = {
  mode: "new",
  id: "",
  idTouched: false,
  name: "",
  city: "",
  plan: "Filial",
  address: "",
  taxId: "",
  phone: "",
  email: "",
  managers: [],
  added: [NO_MANAGER],
};

function formFor(centre: AdminCentre): CentreForm {
  const text = (key: string) => String(centre[key] ?? "");
  return {
    mode: "edit",
    centre,
    id: centre.id,
    idTouched: true,
    name: text("name"),
    city: text("city"),
    plan: text("plan") || "Filial",
    address: text("address"),
    taxId: text("tax_id"),
    phone: text("phone"),
    email: text("email"),
    managers: centre.managers,
    added: centre.managers.length ? [] : [NO_MANAGER],
  };
}

type AdminSelf = Awaited<ReturnType<typeof fetchSelf>>;

function CentresTab({ me }: { me: AdminSelf }) {
  const queryClient = useQueryClient();
  // Accessing a centre as its Gestor principal (confirmed first).
  const [entering, setEntering] = useState<AdminCentre | null>(null);
  const access = useMutation({
    mutationFn: (centre: AdminCentre) =>
      enterCentre(centre, { id: me.id, name: me.name, email: me.email }),
    onError: (error) => {
      setEntering(null);
      setNotice({ tone: "error", text: errorMessage(error) });
    },
  });
  const ending = useMutation({ mutationFn: leaveCentre });
  const active =
    me.access && Date.parse(me.access.expires_at) > Date.now()
      ? me.access
      : null;
  const centres = useQuery({
    queryKey: ["admin-centres"],
    queryFn: fetchAdminCentres,
  });
  const [form, setForm] = useState<CentreForm | null>(null);
  // The receipt delivery set-up of one centre (senders and credentials).
  const [receipts, setReceipts] = useState<AdminCentre | null>(null);
  const [notice, setNotice] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-centres"] });
  const archive = useMutation({
    mutationFn: (centre: AdminCentre) =>
      setCentreStatus(
        centre,
        centre.status === "archived" ? "active" : "archived",
      ),
    onSuccess: (centre) => {
      setNotice({
        tone: "ok",
        text:
          centre.status === "archived"
            ? `${centre.name} foi arquivado · dados preservados, acesso bloqueado`
            : `${centre.name} foi reactivado`,
      });
      void refresh();
    },
    onError: (error) => setNotice({ tone: "error", text: errorMessage(error) }),
  });

  // Emails the invitations of Gestores principais. `done` is what was saved
  // before, to say in the same message.
  const invite = useMutation({
    mutationFn: async ({
      centre,
      managers,
    }: {
      centre: AdminCentre;
      managers: CentreManager[];
      done?: string;
    }) => {
      for (const manager of managers) await emailManager(centre.id, manager);
    },
    onSuccess: (_, { managers, done }) =>
      setNotice({
        tone: "ok",
        text:
          (done ? done + " · convite" : "Convite") +
          ` enviado por email para ${managers.map((m) => m.email).join(", ")}`,
      }),
    onError: (error, { managers, done }) =>
      setNotice({
        tone: "error",
        text:
          (done
            ? `${done} · convite criado para ${managers.map((m) => m.email).join(", ")}, mas o email não foi enviado: `
            : "Email não enviado: ") +
          (toApiError(error).status === 409
            ? "o centro ainda não tem o envio de emails configurado. Configure-o em «Recibos» e envie depois o convite."
            : errorMessage(error)),
      }),
    onSettled: () => void refresh(),
  });

  if (centres.isPending)
    return <div className="min-h-40" role="status" aria-label="A carregar" />;
  if (centres.isError)
    return <Notice tone="error">Não foi possível carregar os centros.</Notice>;

  const items = centres.data;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[#6e6668]">
          {items.length} {items.length === 1 ? "centro" : "centros"} · os
          Gestores principais de cada centro convidam os restantes utilizadores.
        </p>
        <PrimaryButton onClick={() => setForm(EMPTY_FORM)}>
          <Icon name="add" />
          Novo centro
        </PrimaryButton>
      </div>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {active ? (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#f4a3b5] bg-[#fdecef] px-4 py-3 text-[#7a0f2a]"
        >
          <Icon name="admin_panel_settings" />
          <span className="min-w-0 flex-1">
            Acesso activo a{" "}
            <b className="font-semibold">{active.centre_name}</b> como Gestor
            principal · termina às{" "}
            {new Date(active.expires_at).toLocaleTimeString("pt-MZ", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <SecondaryButton
            disabled={access.isPending}
            onClick={() => {
              const centre = items.find((item) => item.id === active.centre_id);
              if (centre) access.mutate(centre);
            }}
          >
            <Icon name="login" />
            Voltar ao centro
          </SecondaryButton>
          <SecondaryButton
            disabled={ending.isPending}
            onClick={() => ending.mutate()}
          >
            <Icon name="logout" />
            Terminar acesso
          </SecondaryButton>
        </div>
      ) : null}
      <div className="grid gap-[12px] [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
        {items.map((centre) => {
          const archived = centre.status === "archived";
          return (
            <article
              key={centre.id}
              className={"admin-card" + (archived ? " opacity-60" : "")}
              aria-label={String(centre.name)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold">{centre.name}</h2>
                  <div className="text-[11px] text-[#6e6668]">
                    {String(centre.city ?? "")}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {archived ? (
                    <span className="admin-pill">Arquivado</span>
                  ) : null}
                  {centre.plan ? (
                    <span className="admin-pill">{String(centre.plan)}</span>
                  ) : null}
                </div>
              </div>
              <div className="admin-id" title="ID único do centro · permanente">
                <Icon name="lock" />
                {centre.id}
              </div>
              <div className="admin-manager">
                <Icon name="workspace_premium" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[#6e6668]">
                    {centre.managers.length > 1
                      ? `Gestores principais · ${centre.managers.length}`
                      : "Gestor principal"}
                  </div>
                  {centre.managers.length ? (
                    <ul className="admin-managers">
                      {centre.managers.map((manager) => (
                        <li
                          key={manager.email}
                          className="flex items-center gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <ManagerSummary manager={manager} />
                          </div>
                          {manager.invitation_id && !archived ? (
                            <button
                              type="button"
                              className="admin-link"
                              disabled={invite.isPending}
                              aria-label={`${manager.emailed_at ? "Reenviar" : "Enviar"} o convite de ${manager.name || manager.email} por email`}
                              onClick={() =>
                                invite.mutate({ centre, managers: [manager] })
                              }
                            >
                              {manager.emailed_at ? "Reenviar" : "Enviar"}
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="font-medium text-[#b50f35]">
                      Sem Gestor principal
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-[#6e6668]">
                <Stat value={centre.student_count} label="alunos" />
                <Stat value={centre.class_count} label="turmas" />
                <Stat value={centre.member_count} label="utilizadores" />
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-[#f4f0f1] pt-2.5">
                {!archived ? (
                  <PrimaryButton
                    onClick={() => setEntering(centre)}
                    disabled={access.isPending}
                  >
                    <Icon name="login" />
                    Aceder
                  </PrimaryButton>
                ) : null}
                <SecondaryButton onClick={() => setForm(formFor(centre))}>
                  <Icon name="edit" />
                  Editar
                </SecondaryButton>
                <SecondaryButton
                  onClick={() => setReceipts(centre)}
                  data-testid={"centre-receipts-" + centre.id}
                >
                  <Icon name="receipt_long" />
                  Recibos
                </SecondaryButton>
                <SecondaryButton
                  disabled={archive.isPending}
                  onClick={() => archive.mutate(centre)}
                >
                  <Icon name={archived ? "unarchive" : "archive"} />
                  {archived ? "Reactivar" : "Arquivar"}
                </SecondaryButton>
              </div>
            </article>
          );
        })}
      </div>
      {entering ? (
        <div className="admin-layer" role="presentation">
          <div
            className="admin-scrim"
            onClick={() => !access.isPending && setEntering(null)}
          />
          <div
            className="admin-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-access-title"
          >
            <h2 id="admin-access-title" className="text-lg font-semibold">
              Aceder a {entering.name}
            </h2>
            <p className="text-[#4a4245]">
              Vai entrar na aplicação deste centro com as permissões do{" "}
              <b className="font-semibold">Gestor principal</b>, durante até 4
              horas ou até terminar o acesso.
            </p>
            <Notice tone="ok">
              O início e o fim do acesso, e tudo o que fizer no centro, ficam
              registados na auditoria do centro em seu nome.
            </Notice>
            <div className="flex justify-end gap-2">
              <SecondaryButton
                disabled={access.isPending}
                onClick={() => setEntering(null)}
              >
                Cancelar
              </SecondaryButton>
              <PrimaryButton
                disabled={access.isPending}
                onClick={() => access.mutate(entering)}
              >
                <Icon name="login" />
                {access.isPending ? "A abrir…" : "Aceder ao centro"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      ) : null}
      {receipts ? (
        <ReceiptDeliveryDialog
          centre={receipts}
          onClose={() => setReceipts(null)}
        />
      ) : null}
      {form ? (
        <CentreDialog
          form={form}
          taken={items.map((item) => item.id)}
          onClose={() => setForm(null)}
          onSaved={(centre, created) => {
            const before = new Set(
              form.centre?.managers.map((manager) => manager.email),
            );
            const invited = centre.managers.filter(
              (manager) =>
                manager.status === "invited" && !before.has(manager.email),
            );
            setForm(null);
            const done = created
              ? `Centro criado · ${centre.id}`
              : "Centro actualizado";
            setNotice({ tone: "ok", text: done });
            if (invited.length)
              invite.mutate({ centre, managers: invited, done });
            void refresh();
          }}
        />
      ) : null}
    </section>
  );
}

/**
 * The direct delivery of a centre's receipts: the sender email address
 * (Resend) and WhatsApp number (Twilio) and the providers' credentials. The
 * centre's Gestores principais only switch each channel on or off.
 */
function ReceiptDeliveryDialog({
  centre,
  onClose,
}: {
  centre: AdminCentre;
  onClose: () => void;
}) {
  const [data, setData] = useState<ReceiptDeliveryAdmin | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  useEffect(() => {
    let live = true;
    fetchReceiptDelivery(centre.id)
      .then((value) => live && setData(value))
      .catch((error) => live && setLoadError(errorMessage(error)));
    return () => {
      live = false;
    };
  }, [centre.id]);
  const saveSender = (key: "email_from" | "whatsapp_from", raw: string) => {
    if (!data) return false;
    const value = raw.trim();
    const email = key === "email_from";
    const normalised = email ? value : value ? whatsappNumber(value) : "";
    if (email ? value && !isEmail(value) : value && !normalised) {
      setNotice({
        tone: "error",
        text: email
          ? "Email remetente inválido"
          : "Número WhatsApp inválido · use o formato +258 84 000 0000",
      });
      return false;
    }
    if (normalised === data[key]) return true;
    saveReceiptSenders(centre.id, {
      email_from: data.email_from,
      whatsapp_from: data.whatsapp_from,
      [key]: normalised,
    })
      .then((value) => {
        setData(value);
        setNotice({
          tone: "ok",
          text: email
            ? "Email remetente guardado"
            : "Número WhatsApp remetente guardado",
        });
      })
      .catch((error) =>
        setNotice({ tone: "error", text: errorMessage(error) }),
      );
    return true;
  };
  const rds = {
    canEdit: true,
    creds: data?.credentials ?? null,
    credsError: loadError,
    saveCreds: async (
      provider: "resend" | "twilio",
      values: Record<string, string> | null,
    ) => {
      const name = provider === "resend" ? "Resend" : "Twilio";
      try {
        const status = await saveCentreCredentials(centre.id, provider, values);
        setData((current) =>
          current
            ? {
                ...current,
                credentials: { ...current.credentials, [provider]: status },
              }
            : current,
        );
        setNotice({
          tone: "ok",
          text: values
            ? `Credenciais do ${name} guardadas`
            : `Credenciais do ${name} removidas · envio directo desactivado no centro`,
        });
        return true;
      } catch (error) {
        setNotice({ tone: "error", text: errorMessage(error) });
        return false;
      }
    },
  };
  const channels = [
    {
      provider: "resend" as const,
      key: "email_from" as const,
      title: "Email (Resend)",
      label: "Email remetente",
      placeholder: "recibos@seu-dominio.co.mz",
      hint: "Domínio verificado no Resend.",
    },
    {
      provider: "twilio" as const,
      key: "whatsapp_from" as const,
      title: "WhatsApp (Twilio)",
      label: "Número WhatsApp remetente",
      placeholder: "+258 84 000 0000",
      hint: "Número activo para WhatsApp no Twilio.",
    },
  ];
  return (
    <div className="admin-layer" role="presentation">
      <div className="admin-scrim" onClick={onClose} />
      <div
        className="admin-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-receipts-title"
        data-testid="admin-receipt-delivery"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="admin-receipts-title" className="text-lg font-semibold">
              Recibos · {centre.name}
            </h2>
            <p className="text-[#6e6668]">
              Remetentes e credenciais do envio directo de recibos. Os Gestores
              principais do centro apenas activam ou desactivam cada canal. O
              email serve também para enviar os convites do centro.
            </p>
          </div>
          <SecondaryButton onClick={onClose} aria-label="Fechar">
            <Icon name="close" />
          </SecondaryButton>
        </div>
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        {loadError ? <Notice tone="error">{loadError}</Notice> : null}
        {!data && !loadError ? (
          <div className="min-h-24" role="status" aria-label="A carregar" />
        ) : null}
        {data
          ? channels.map((channel) => (
              <section
                key={channel.provider}
                className="flex flex-col gap-2 border-t border-[#f1eced] pt-3"
              >
                <h3 className="font-semibold">{channel.title}</h3>
                <SenderField
                  label={channel.label}
                  value={data[channel.key]}
                  placeholder={channel.placeholder}
                  disabled={false}
                  onSave={(value) => saveSender(channel.key, value)}
                  testId={"admin-receipt-" + channel.key}
                />
                <span className="text-[11px] text-[#8a8083]">
                  {channel.hint}
                </span>
                <Credentials provider={channel.provider} rds={rds} />
              </section>
            ))
          : null}
      </div>
    </div>
  );
}

function ManagerSummary({ manager }: { manager: CentreManager }) {
  return (
    <>
      <div className="truncate font-medium">
        {manager.name || manager.email}
      </div>
      <div className="truncate text-xs text-[#6e6668]">
        {manager.email}
        {manager.status !== "invited"
          ? ""
          : manager.emailed_at
            ? " · convite enviado a " + instantDayLabel(manager.emailed_at)
            : " · convite pendente, email não enviado"}
      </div>
    </>
  );
}

function Stat({ value, label }: { value: unknown; label: string }) {
  return (
    <div>
      <div className="text-lg font-semibold text-[#1f1a1c]">
        {typeof value === "number" ? value : 0}
      </div>
      {label}
    </div>
  );
}

function CentreDialog({
  form: initial,
  taken,
  onClose,
  onSaved,
}: {
  form: CentreForm;
  taken: string[];
  onClose: () => void;
  onSaved: (centre: AdminCentre, created: boolean) => void;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const isNew = form.mode === "new";
  const set =
    (key: keyof CentreForm) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = event.target.value;
      setForm((current) => {
        const next = { ...current, [key]: value };
        if (key === "id") {
          next.id = value
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, "-")
            .replace(/-{2,}/g, "-")
            .slice(0, 40);
          next.idTouched = true;
        }
        if ((key === "name" || key === "city") && isNew && !next.idTouched)
          next.id = slugify(next.name + " " + next.city.split(/[·,]/)[0]);
        return next;
      });
    };
  const idFormat =
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.id) && form.id.length >= 3;
  const idTaken = isNew && taken.includes(form.id);
  const setAdded = (index: number, change: Partial<typeof NO_MANAGER>) =>
    setForm((current) => ({
      ...current,
      added: current.added.map((row, at) =>
        at === index ? { ...row, ...change } : row,
      ),
    }));
  // Rows left empty are ignored.
  const added = form.added
    .map((row) => ({
      email: row.email.trim().toLowerCase(),
      name: row.name.trim(),
    }))
    .filter((row) => row.email || row.name);
  const managers = [
    ...form.managers.map(({ email, name }) => ({
      email: email.toLowerCase(),
      name,
    })),
    ...added,
  ];
  const managersChanged =
    added.length > 0 ||
    form.managers.length !== (initial.centre?.managers.length ?? 0);

  const save = useMutation({
    mutationFn: (input: CentreInput) =>
      isNew ? createCentre(input) : updateCentre(initial.centre!, input),
    onSuccess: (centre) => onSaved(centre, isNew),
    onError: (cause) => setError(errorMessage(cause)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const emails = managers.map((manager) => manager.email);
    const repeated = emails.find((email, at) => emails.indexOf(email) !== at);
    const problem = firstError(
      !form.name.trim() || !form.city.trim()
        ? "Indique o nome e a localização"
        : "",
      isNew && !idFormat
        ? "ID inválido · use 3 a 40 caracteres: a-z, 0-9 e hífens"
        : "",
      idTaken ? "Este ID já está a ser usado por outro centro" : "",
      textError("Nome", form.name, IR.centreName),
      textError("Localização", form.city, IR.centreCity),
      taxIdError("NUIT", form.taxId, IR.centreTaxId),
      phoneError("Telefone", form.phone, IR.centrePhone),
      textError("Email", form.email, IR.centreEmail),
      textError("Endereço", form.address, IR.centreAddress),
      (isNew || managersChanged) && !managers.length
        ? "Indique pelo menos um Gestor principal"
        : "",
      added.some((manager) => !EMAIL_PATTERN.test(manager.email))
        ? "Email do Gestor principal inválido"
        : "",
      repeated ? `${repeated} está repetido nos Gestores principais` : "",
      ...added.map((manager) =>
        textError("Nome do Gestor principal", manager.name, IR.invitationName),
      ),
    );
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    save.mutate({
      id: form.id,
      name: form.name,
      city: form.city,
      plan: form.plan,
      address: form.address,
      tax_id: form.taxId,
      phone: form.phone,
      email: form.email,
      status: initial.centre?.status === "archived" ? "archived" : "active",
      ...(isNew || managersChanged ? { managers } : {}),
    });
  };

  return (
    <div className="admin-layer" role="presentation">
      <div className="admin-scrim" onClick={onClose} />
      <form
        className="admin-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-centre-title"
        onSubmit={submit}
        noValidate
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-centre-title" className="text-lg font-semibold">
            {isNew ? "Novo centro" : "Editar centro"}
          </h2>
          <button
            type="button"
            className="admin-link"
            onClick={onClose}
            aria-label="Fechar"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome">
            <input value={form.name} onChange={set("name")} autoFocus />
          </Field>
          <Field label="Localização">
            <input
              value={form.city}
              onChange={set("city")}
              placeholder="Maputo · Sommerschield"
            />
          </Field>
          <Field
            label="ID do centro"
            hint={
              !isNew
                ? "O ID é permanente e não pode ser alterado."
                : idTaken
                  ? "Este ID já está a ser usado por outro centro"
                  : "Letras minúsculas, números e hífens · não poderá ser alterado"
            }
          >
            <input
              value={form.id}
              onChange={set("id")}
              disabled={!isNew}
              className="font-mono"
            />
          </Field>
          <Field label="Tipo">
            <select value={form.plan} onChange={set("plan")}>
              {CENTRE_PLANS.map((plan) => (
                <option key={plan}>{plan}</option>
              ))}
            </select>
          </Field>
          <Field label="NUIT">
            <input
              value={form.taxId}
              onChange={set("taxId")}
              inputMode="numeric"
            />
          </Field>
          <Field label="Telefone">
            <input value={form.phone} onChange={set("phone")} inputMode="tel" />
          </Field>
          <Field label="Email">
            <input value={form.email} onChange={set("email")} type="email" />
          </Field>
        </div>
        <Field label="Endereço">
          <input value={form.address} onChange={set("address")} />
        </Field>
        <fieldset className="admin-fieldset">
          <legend>Gestores principais</legend>
          <p className="text-xs text-[#6e6668]">
            Têm acesso total ao centro e gerem os restantes membros. Quem ainda
            não tem conta fica com o papel ao iniciar sessão com o email
            indicado.
            {form.managers.length
              ? " Quem for retirado continua no centro como Secretaria."
              : ""}
          </p>
          {form.managers.length ? (
            <ul className="admin-managers">
              {form.managers.map((manager) => (
                <li key={manager.email} className="admin-manager-row">
                  <div className="min-w-0 flex-1">
                    <ManagerSummary manager={manager} />
                  </div>
                  <button
                    type="button"
                    className="admin-link"
                    title="Retirar Gestor principal"
                    aria-label={`Retirar ${manager.name || manager.email}`}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        managers: current.managers.filter(
                          (item) => item !== manager,
                        ),
                      }))
                    }
                  >
                    <Icon name="person_remove" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {form.added.map((row, index) => (
            <div
              key={index}
              role="group"
              aria-label={`Novo Gestor principal ${index + 1}`}
              className="grid gap-3 sm:grid-cols-2"
            >
              <Field label="Email">
                <input
                  value={row.email}
                  onChange={(event) =>
                    setAdded(index, { email: event.target.value })
                  }
                  type="email"
                  autoCapitalize="none"
                  placeholder="gestor@exemplo.co.mz"
                />
              </Field>
              <Field label="Nome (opcional)">
                <input
                  value={row.name}
                  onChange={(event) =>
                    setAdded(index, { name: event.target.value })
                  }
                />
              </Field>
            </div>
          ))}
          <div>
            <SecondaryButton
              disabled={
                form.managers.length + form.added.length >= MAX_CENTRE_MANAGERS
              }
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  added: [...current.added, NO_MANAGER],
                }))
              }
            >
              <Icon name="person_add" />
              Adicionar Gestor principal
            </SecondaryButton>
          </div>
        </fieldset>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <div className="flex justify-end gap-2">
          <SecondaryButton onClick={onClose}>Cancelar</SecondaryButton>
          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            disabled={save.isPending}
          >
            {save.isPending
              ? "A guardar…"
              : isNew
                ? "Criar centro"
                : "Guardar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Audit trail
// ---------------------------------------------------------------------------

const ACTIONS: Record<string, [label: string, tone: string]> = {
  create: ["Criação", "ok"],
  update: ["Alteração", "info"],
  delete: ["Remoção", "bad"],
  cancel: ["Anulação", "warn"],
  pay: ["Pagamento", "ok"],
  login: ["Sessão", "muted"],
  export: ["Exportação", "info"],
  perm: ["Acessos", "bad"],
};

const MODULES = [
  "Avaliações",
  "Centros e acessos",
  "Cursos e turmas",
  "Despesas",
  "Estudantes",
  "Presenças",
  "Mensalidades",
];

const PAGE = 25;

function AuditTab() {
  const centres = useQuery({
    queryKey: ["admin-centres"],
    queryFn: fetchAdminCentres,
  });
  const [filters, setFilters] = useState({
    q: "",
    centre: "",
    action: "",
    module: "",
    from: "",
    to: "",
  });
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const params = {
    q: filters.q.trim() || undefined,
    centre_id: filters.centre || undefined,
    action: filters.action || undefined,
    module_label: filters.module || undefined,
    occurred_from: filters.from || undefined,
    occurred_to: filters.to || undefined,
    sort: "-occurred_at",
    limit: PAGE,
    offset,
  };
  const page = useQuery({
    queryKey: ["admin-audit", params],
    queryFn: () => fetchAuditPage(params),
    placeholderData: keepPreviousData,
  });
  const centreName = (id: unknown) => {
    const centre = centres.data?.find((item) => item.id === id);
    if (!centre) return String(id ?? "");
    const city = String(centre.city ?? "").split(" · ")[0];
    return city ? `${centre.name} · ${city}` : centre.name;
  };
  const setFilter =
    (key: keyof typeof filters) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setFilters((current) => ({ ...current, [key]: event.target.value }));
      setOffset(0);
    };

  return (
    <section className="flex flex-col gap-4">
      <div className="admin-filters">
        <input
          type="search"
          placeholder="Procurar descrição, utilizador ou IP…"
          value={filters.q}
          onChange={setFilter("q")}
          aria-label="Procurar"
          maxLength={100}
        />
        <select
          value={filters.centre}
          onChange={setFilter("centre")}
          aria-label="Centro"
        >
          <option value="">Todos os centros</option>
          {(centres.data ?? []).map((centre) => (
            <option key={centre.id} value={centre.id}>
              {centreName(centre.id)}
            </option>
          ))}
        </select>
        <select
          value={filters.action}
          onChange={setFilter("action")}
          aria-label="Acção"
        >
          <option value="">Todas as acções</option>
          {Object.entries(ACTIONS).map(([id, [label]]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={filters.module}
          onChange={setFilter("module")}
          aria-label="Módulo"
        >
          <option value="">Todos os módulos</option>
          {MODULES.map((module) => (
            <option key={module}>{module}</option>
          ))}
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={setFilter("from")}
          aria-label="Desde"
        />
        <input
          type="date"
          value={filters.to}
          onChange={setFilter("to")}
          aria-label="Até"
        />
      </div>
      {page.isError ? (
        <Notice tone="error">Não foi possível carregar a auditoria.</Notice>
      ) : (
        <div className="admin-card p-0">
          <table className="admin-table admin-audit">
            <thead>
              <tr>
                <th>Data</th>
                <th>Utilizador</th>
                <th>Acção</th>
                <th>Módulo</th>
                <th>Centro</th>
                <th className="w-full">Descrição</th>
              </tr>
            </thead>
            <tbody>
              {(page.data?.items ?? []).map((event) => {
                const [label, tone] = ACTIONS[String(event.action)] ?? [
                  String(event.action ?? "—"),
                  "muted",
                ];
                const expanded = open === event.id;
                return (
                  <AuditRow
                    key={event.id}
                    expanded={expanded}
                    onToggle={() => setOpen(expanded ? null : event.id)}
                    cells={[
                      dateTime(event.occurred_at),
                      String(event.user_name ?? "—"),
                      <span className={"admin-tone admin-tone-" + tone}>
                        {label}
                      </span>,
                      String(event.module_label ?? "—"),
                      centreName(event.centre_id),
                      String(event.description ?? ""),
                    ]}
                    details={[
                      ["IP", String(event.ip_address || "—")],
                      ["Dispositivo", String(event.device_label || "—")],
                      ["Antes", String(event.value_before || "—")],
                      ["Depois", String(event.value_after || "—")],
                    ]}
                  />
                );
              })}
            </tbody>
          </table>
          {page.data && !page.data.total ? (
            <p className="p-6 text-center text-[#6e6668]">
              Nenhuma operação encontrada com estes filtros.
            </p>
          ) : null}
          <Pager
            offset={offset}
            limit={PAGE}
            total={page.data?.total ?? 0}
            onOffset={setOffset}
          />
        </div>
      )}
    </section>
  );
}

function AuditRow({
  cells,
  details,
  expanded,
  onToggle,
}: {
  cells: ReactNode[];
  details: [string, string][];
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        className={"admin-row" + (expanded ? " admin-row-open" : "")}
        onClick={onToggle}
        tabIndex={0}
        aria-expanded={expanded}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onToggle();
          }
        }}
      >
        {cells.map((cell, index) => (
          <td key={index} className={index === 5 ? "admin-wrap" : undefined}>
            {cell}
          </td>
        ))}
      </tr>
      {expanded ? (
        <tr className="admin-row-details">
          <td colSpan={cells.length}>
            <dl>
              {details.map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </td>
        </tr>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// Sign-ins
// ---------------------------------------------------------------------------

function SignInsTab() {
  const [offset, setOffset] = useState(0);
  const params = { sort: "-signed_in_at", limit: PAGE, offset };
  const page = useQuery({
    queryKey: ["admin-sign-ins", params],
    queryFn: () => fetchSignInsPage(params),
    placeholderData: keepPreviousData,
  });
  if (page.isError)
    return (
      <Notice tone="error">
        Não foi possível carregar os inícios de sessão.
      </Notice>
    );
  return (
    <section className="admin-card p-0">
      <table className="admin-table admin-signins">
        <thead>
          <tr>
            <th>Data</th>
            <th>Utilizador</th>
            <th>Email</th>
            <th>Validade do token</th>
            <th>Estado</th>
            <th>Impressão digital</th>
          </tr>
        </thead>
        <tbody>
          {(page.data?.items ?? []).map((item) => {
            const valid =
              Date.parse(String(item.token_expires_at)) > Date.now();
            const fingerprint = String(item.token_fingerprint ?? "");
            return (
              <tr key={item.id}>
                <td>{dateTime(item.signed_in_at)}</td>
                <td>{String(item.user_name ?? "—")}</td>
                <td>{String(item.email ?? "—")}</td>
                <td data-m-label="Validade do token">
                  {dateTime(item.token_expires_at)}
                </td>
                <td>
                  <span
                    className={
                      "admin-tone admin-tone-" + (valid ? "ok" : "muted")
                    }
                  >
                    {valid ? "Válido" : "Expirado"}
                  </span>
                </td>
                <td
                  data-m-label="Impressão digital"
                  className="font-mono text-xs"
                  title={fingerprint}
                >
                  {fingerprint.slice(0, 16)}…
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {page.data && !page.data.total ? (
        <p className="p-6 text-center text-[#6e6668]">
          Ainda não há inícios de sessão.
        </p>
      ) : null}
      <Pager
        offset={offset}
        limit={PAGE}
        total={page.data?.total ?? 0}
        onOffset={setOffset}
      />
    </section>
  );
}
