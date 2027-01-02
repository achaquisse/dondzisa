import { Component } from "react";
import type { ReactNode } from "react";
import i18n from "../i18n.ts";
import { errorCause, logError } from "../data/errors.ts";
import { StatusScreen } from "./StatusScreen.tsx";

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string }) {
    logError(`Showing the app${info.componentStack ?? ""}`, error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <StatusScreen
        role="alert"
        message={i18n.t("Ocorreu um erro inesperado.")}
        cause={errorCause(this.state.error)}
        action={i18n.t("Recarregar")}
        onAction={() => window.location.reload()}
      />
    );
  }
}
