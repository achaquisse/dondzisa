import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  applyOperation,
  fetchCollection,
  fetchListPage,
  fetchManagementData,
  fetchResource,
  getAccessToken,
  NO_CENTRE,
  onUnauthorized,
  fetchMessagingCredentials,
  scanDocument,
  emailInvitation,
  sendReceipt,
  signOut,
  toApiError,
} from "./data/api.ts";
import type {
  ListParams,
  ManagementData,
  ScanRequest,
  WriteOperation,
} from "./data/api.ts";
import {
  assemble,
  collectionPath,
  diffManagementData,
  findCollection,
  listPath,
} from "./data/resources.ts";
import type { StudentImageChange } from "./data/resources.ts";
import type { ReceiptDeliveryRequest } from "./data/receiptDelivery.ts";
import { ADMIN_PATH, isAdminPath, screenFromPath } from "./router/paths.ts";
import { translateIds, translateOperation } from "./data/identity.ts";
import { errorCause } from "./data/errors.ts";
import { createSaveQueue } from "./data/saveQueue.ts";
import type { SaveQueue } from "./data/saveQueue.ts";
import { ManagementController } from "./ManagementController.tsx";
import { StatusScreen } from "./components/StatusScreen.tsx";
import { SaveStatus } from "./components/SaveStatus.tsx";
import { CentreAccessBanner } from "./components/CentreAccessBanner.tsx";
import { InstallPrompt } from "./components/InstallPrompt.tsx";
import { UpdateNotice } from "./components/UpdateNotice.tsx";
import {
  applyAppUpdate,
  reloadForMissingCode,
  useAppUpdateReady,
} from "./pwa/appUpdate.ts";
import { useOnline } from "./pwa/online.ts";
import {
  endCentreAccessQuietly,
  readCentreAccess,
} from "./admin/centreAccess.ts";

// Only platform administrators need it.
const AdministratorArea = lazy(() =>
  import("./admin/AdministratorArea.tsx")
    .catch(reloadForMissingCode)
    .then((module) => ({ default: module.AdministratorArea })),
);

const managementDataKey = ["management-data"] as const;

const readSessionCentre = (): string | null => {
  try {
    const session = JSON.parse(localStorage.getItem("omni_auth_v1") || "null");
    const slug = session?.pendingLogin?.centre?.slug ?? session?.centre;
    return typeof slug === "string" && slug ? slug : null;
  } catch {
    return null;
  }
};

/** Whether every change has reached the server. */
const isSaved = (queue: SaveQueue) => {
  const { state, pending } = queue.getStatus();
  return state === "idle" && !pending;
};

export function Management() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const baseline = useRef<ManagementData | null>(null);
  const loadedCentre = useRef<string | null>(null);
  const controller = useRef<ManagementController | null>(null);
  const ids = useRef(new Map<string, string>());
  const shownCentre = useRef("");
  const showRecurring = useRef(async () => {});
  const [queue] = useState(() =>
    createSaveQueue({
      save: async (operation: WriteOperation) => {
        const translated = translateOperation(operation, ids.current);
        const saved = await applyOperation(
          "kind" in operation && operation.kind === "image"
            ? { ...operation, path: translated.path }
            : translated,
        );
        const photoPath = translated.path.match(
          /^\/centres\/([^/]+)\/students\/([^/]+)\/photo$/,
        );
        if (photoPath)
          await queryClient.invalidateQueries({
            queryKey: [
              "student-photo",
              decodeURIComponent(photoPath[1]),
              decodeURIComponent(photoPath[2]),
            ],
          });
        await queryClient.invalidateQueries({
          queryKey: ["collection-data"],
          refetchType: "none",
        });
        if (
          operation.method === "POST" &&
          operation.localId &&
          saved?.id &&
          saved.id !== operation.localId
        ) {
          const renamed = new Map([[operation.localId, saved.id]]);
          ids.current.set(operation.localId, saved.id);
          if (baseline.current)
            baseline.current = translateIds(baseline.current, renamed);
          controller.current?.renameIds(renamed);
        }
        if (translated.path.includes("/recurring-expenses/"))
          void showRecurring.current();
        return saved;
      },
    }),
  );
  const [authenticated, setAuthenticated] = useState(() => !!getAccessToken());
  const [sessionKey, setSessionKey] = useState(0);
  const [centre, setCentre] = useState(readSessionCentre);
  const inAdmin = isAdminPath(pathname);
  const screen = screenFromPath(pathname) ?? "dash";

  // A new version of the app is put to use between screens, when nothing the
  // user is doing can be lost. It goes first: the requests of the next screen
  // would keep the browser from switching versions.
  const updateReady = useAppUpdateReady();
  const place = `${authenticated}:${inAdmin}:${screen}`;
  const [lastPlace, setLastPlace] = useState(place);
  const [updating, setUpdating] = useState(false);
  if (place !== lastPlace) {
    setLastPlace(place);
    if (updateReady && isSaved(queue)) setUpdating(true);
  }
  useEffect(() => {
    if (!updating) return;
    void queue.flush().then(() => {
      if (isSaved(queue)) applyAppUpdate();
      else setUpdating(false);
    });
  }, [updating, queue]);

  const activeRequest = `${sessionKey}:${centre}:${screen}`;
  const activeRequestRef = useRef(activeRequest);
  activeRequestRef.current = activeRequest;

  const data = useQuery({
    queryKey: [...managementDataKey, sessionKey, centre, screen],
    queryFn: async () => {
      await queue.flush();
      const loaded = await fetchManagementData(
        centre,
        screen,
        (collection, selected) =>
          queryClient.fetchQuery({
            queryKey: [
              "collection-data",
              sessionKey,
              selected,
              collection.name,
            ],
            queryFn: () =>
              fetchCollection(collectionPath(collection, selected)),
            staleTime: Infinity,
          }),
      );
      if (activeRequestRef.current === activeRequest) {
        baseline.current = structuredClone(loaded.data);
        loadedCentre.current = loaded.centre;
      }
      return loaded;
    },
    enabled: authenticated && !inAdmin && !updating,
    retry: (failureCount, error) =>
      toApiError(error).retryable && failureCount < 3,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const endSession = useCallback(() => {
    const finish = () => {
      signOut();
      queue.reset();
      baseline.current = null;
      loadedCentre.current = null;
      ids.current.clear();
      queryClient.removeQueries({ queryKey: managementDataKey });
      queryClient.removeQueries({ queryKey: ["collection-data"] });
      queryClient.removeQueries({ queryKey: ["student-photo"] });
      queryClient.removeQueries({ queryKey: ["admin-self"] });
      queryClient.removeQueries({ queryKey: ["admin-centres"] });
      queryClient.removeQueries({ queryKey: ["admin-audit"] });
      queryClient.removeQueries({ queryKey: ["admin-sign-ins"] });
      setCentre(null);
      setAuthenticated(false);
    };
    // An administrator's access to a centre ends with the session: the
    // request goes out before the credentials are cleared.
    if (readCentreAccess()) void endCentreAccessQuietly().finally(finish);
    else finish();
  }, [queue, queryClient]);

  useEffect(
    () =>
      onUnauthorized(() => {
        try {
          localStorage.removeItem("omni_auth_v1");
        } catch {}
        endSession();
        setSessionKey((key) => key + 1);
      }),
    [endSession],
  );

  const handleDataChange = useCallback(
    (changes: Partial<ManagementData>) => {
      if (!baseline.current || !loadedCentre.current) return;
      const operations = diffManagementData(
        baseline.current,
        changes,
        loadedCentre.current,
      );
      baseline.current = { ...baseline.current, ...changes };
      queue.enqueue(operations);
    },
    [queue],
  );

  // A recurring expense that started in a past month, or was resumed, has
  // expenses the server registers by itself: they join those on the screen.
  showRecurring.current = async () => {
    const shown = controller.current;
    const selected = loadedCentre.current;
    const expenses = findCollection("expenses")!;
    if (!selected) return;
    try {
      await queue.flush();
      const wire = await fetchCollection(collectionPath(expenses, selected));
      // What was being saved meanwhile now has its final id.
      await queue.flush();
      if (!baseline.current || !isSaved(queue)) return;
      if (!shown || controller.current !== shown) return;
      const known = new Set(baseline.current.finance.L.map((item) => item.id));
      const added = assemble({ expenses: wire }).finance.L.filter(
        (item) => item.recId && !known.has(item.id),
      );
      if (!added.length) return;
      shown.addExpenses(structuredClone(added));
      const { finance } = baseline.current;
      baseline.current = {
        ...baseline.current,
        finance: { ...finance, L: [...finance.L, ...added] },
      };
    } catch {
      // They appear when the screen is next opened.
    }
  };

  const handleStudentImagesChange = useCallback(
    (changes: StudentImageChange[]) => {
      if (!loadedCentre.current) return;
      const selected = loadedCentre.current;
      queue.enqueue(
        changes.map(({ studentId, documentId, image }): WriteOperation => {
          const student = encodeURIComponent(studentId);
          const suffix =
            documentId === undefined
              ? "/photo"
              : `/documents/${encodeURIComponent(documentId)}/image`;
          const path = listPath(`/students/${student}${suffix}`, selected);
          return image === null
            ? { method: "DELETE", path }
            : { kind: "image", method: "PUT", path, body: image };
        }),
      );
    },
    [queue],
  );

  const handleFetchListPage = useCallback(
    (path: string, params: ListParams) =>
      queue
        .flush()
        .then(() =>
          fetchListPage(listPath(path, loadedCentre.current ?? ""), params),
        ),
    [queue],
  );

  const handleFetchResource = useCallback(
    (path: string, params: ListParams) =>
      queue
        .flush()
        .then(() =>
          fetchResource(listPath(path, loadedCentre.current ?? ""), params),
        ),
    [queue],
  );

  const handleScanDocument = useCallback(
    (request: ScanRequest) =>
      scanDocument(
        listPath("/document-scans", loadedCentre.current ?? ""),
        request,
      ),
    [],
  );

  const handleSendReceipt = useCallback(
    (request: ReceiptDeliveryRequest) =>
      queue
        .flush()
        .then(() =>
          sendReceipt(
            listPath("/receipt-deliveries", loadedCentre.current ?? ""),
            request,
          ),
        ),
    [queue],
  );

  // The invitation may have just been made: it is saved first, and is known to
  // the server by the id it got there.
  const handleEmailInvitation = useCallback(
    async (invitation: { id: string; centre: string }) => {
      await queue.flush();
      if (!isSaved(queue)) throw new Error(t("O convite não foi guardado."));
      const id = ids.current.get(invitation.id) ?? invitation.id;
      const sent = await emailInvitation(
        listPath(
          `/user-invitations/${encodeURIComponent(id)}/email`,
          invitation.centre,
        ),
      );
      await queryClient.invalidateQueries({
        queryKey: ["collection-data"],
        refetchType: "none",
      });
      return sent;
    },
    [queue, queryClient, t],
  );

  const messagingCredentials = useMemo(
    () => ({
      load: () =>
        fetchMessagingCredentials(
          listPath("/messaging-credentials", loadedCentre.current ?? ""),
        ),
    }),
    [],
  );

  const handleCentreChange = useCallback(
    (slug: string) => {
      if (slug === loadedCentre.current) return;
      baseline.current = null;
      loadedCentre.current = null;
      queryClient.removeQueries({ queryKey: managementDataKey });
      setCentre(slug);
    },
    [queryClient],
  );

  const waitForStudentSaves = useCallback(
    () =>
      queue.flush().then(() => {
        const status = queue.getStatus();
        if (status.state === "error") throw status.error;
      }),
    [queue],
  );

  const handleAuthenticated = useCallback(() => {
    setCentre(readSessionCentre());
    setSessionKey((key) => key + 1);
    setAuthenticated(true);
  }, []);

  // Back online: load what failed and save what is waiting.
  const online = useOnline();
  const wasOnline = useRef(online);
  const { isError, refetch } = data;
  useEffect(() => {
    const returned = online && !wasOnline.current;
    wasOnline.current = online;
    if (!returned) return;
    if (isError) void refetch();
    const status = queue.getStatus();
    if (status.state === "error" && status.error?.retryable) void queue.retry();
  }, [online, isError, refetch, queue]);

  if (data.data?.centre) shownCentre.current = data.data.centre;

  const loading = <StatusScreen message={t("A carregar…")} />;
  let content: ReactNode;
  if (updating) content = loading;
  else if (authenticated && inAdmin)
    // Platform administration: its own data, no centre required.
    content = (
      <Suspense fallback={loading}>
        <AdministratorArea onSignOut={endSession} />
      </Suspense>
    );
  else if (authenticated && data.isError && data.error.message === NO_CENTRE)
    // Accounts without a centre (platform administrators) go there too.
    content = <Navigate to={ADMIN_PATH} replace />;
  else if (
    authenticated &&
    !online &&
    (data.isPending || data.isFetching || data.isError)
  )
    content = (
      <StatusScreen
        role="alert"
        message={t(
          "Sem ligação à Internet. Os dados aparecem assim que a ligação voltar.",
        )}
        action={t("Tentar novamente")}
        onAction={() => void data.refetch()}
      />
    );
  else if (authenticated && (data.isPending || data.isFetching))
    content = loading;
  else if (authenticated && data.isError)
    content = (
      <StatusScreen
        role="alert"
        message={t("Não foi possível carregar os dados.")}
        cause={errorCause(data.error)}
        action={t("Tentar novamente")}
        onAction={() => void data.refetch()}
      />
    );

  return (
    <>
      {content ?? (
        <>
          <ManagementController
            key={`${sessionKey}:${shownCentre.current}:${screen}`}
            ref={controller}
            routePath={pathname}
            routeSearch={search}
            navigate={navigate}
            data={authenticated ? (data.data?.data ?? null) : null}
            centre={authenticated ? (data.data?.centre ?? null) : null}
            onCentreChange={handleCentreChange}
            authenticated={authenticated}
            onDataChange={handleDataChange}
            onStudentImagesChange={handleStudentImagesChange}
            waitForStudentSaves={waitForStudentSaves}
            onAuthenticated={handleAuthenticated}
            onSignOut={endSession}
            fetchListPage={handleFetchListPage}
            fetchResource={handleFetchResource}
            scanDocument={handleScanDocument}
            sendReceipt={handleSendReceipt}
            emailInvitation={handleEmailInvitation}
            messagingCredentials={messagingCredentials}
          />
          {authenticated && <SaveStatus queue={queue} />}
          {authenticated && (
            <CentreAccessBanner centre={data.data?.centre ?? null} />
          )}
        </>
      )}
      <div className="app-prompts">
        <UpdateNotice queue={queue} />
        {authenticated && <InstallPrompt />}
      </div>
    </>
  );
}
