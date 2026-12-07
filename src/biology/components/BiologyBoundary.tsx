import {Component, type ReactNode, type ErrorInfo} from 'react';
export default class BiologyBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state={failed:false};
  static getDerivedStateFromError() {return {failed:true};}
  componentDidCatch(error:Error, info:ErrorInfo){console.error('BioLab rendering failed',error,info.componentStack);}
  render() {return this.state.failed ? <section role="alert" className="biolab-recovery"><span>BIOLAB · IB BIOLOGY</span><h1>BioLab could not load</h1><p>Reload the current page to retry. Your saved progress will remain on this device.</p><div><button className="btn primary" onClick={() => location.reload()}>Reload BioLab</button><a className="btn secondary" href="#biology">Biology overview</a><a className="btn secondary" href="#home">All subjects</a></div></section> : this.props.children;}
}
