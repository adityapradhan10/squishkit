/**
 * Keeps one tool's render error from blanking the page: the tool area shows a short message and a
 * button that mounts the tool again from scratch. Every tool island is wrapped (see scripts/gen.ts),
 * which also provides the tool's "send to" targets to any output that offers them.
 */
import { Component, Fragment, type ComponentType, type ReactNode } from 'react';
import { SendTargets } from '../components/SendTo';
import type { SendTarget } from './registry';
import type { ShellStrings } from './shell-strings';

interface Props {
  ui: ShellStrings;
  children: ReactNode;
}

export class ToolErrorBoundary extends Component<Props, { failed: boolean; generation: number }> {
  override state = { failed: false, generation: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    // Shown in the browser console only; nothing is reported anywhere.
    console.warn('Tool crashed:', error);
  }

  override render() {
    const { ui, children } = this.props;
    if (!this.state.failed) return <Fragment key={this.state.generation}>{children}</Fragment>;
    return (
      <div role="alert" className="crashed">
        <p>{ui.common.crashed}</p>
        <button type="button" className="btn" onClick={() => this.setState((s) => ({ failed: false, generation: s.generation + 1 }))}>
          {ui.common.restart}
        </button>
      </div>
    );
  }
}

export function withBoundary<P extends { ui: ShellStrings; targets: readonly SendTarget[] }>(Tool: ComponentType<P>): ComponentType<P> {
  function Bounded(props: P) {
    return (
      <ToolErrorBoundary ui={props.ui}>
        <SendTargets.Provider value={props.targets}>
          <Tool {...props} />
        </SendTargets.Provider>
      </ToolErrorBoundary>
    );
  }
  Bounded.displayName = `Bounded(${Tool.displayName ?? Tool.name})`;
  return Bounded;
}
