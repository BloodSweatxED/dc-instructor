import { Component } from 'react';

// Keeps a failure in the pictures from blanking the whole app, such as an old
// browser, a lost connection, or a page left open while a new version goes live.
export default class Contained extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
