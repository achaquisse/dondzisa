import { Logic } from "./logic.ts";
import { AppLayout } from "./layout/AppLayout.tsx";
import { AuthView } from "./pages/AuthView.tsx";

export class ManagementController extends Logic {
  render() {
    if (!this.state.ready) return null;
    if (!this.props.authenticated || !this.props.data)
      return <AuthView v={this.authVals()} />;
    const v = this.renderVals();
    return v.inAuth ? <AuthView v={v} /> : <AppLayout v={v} />;
  }
}
