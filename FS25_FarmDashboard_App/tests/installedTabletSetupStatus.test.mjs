// Run the installed API harness with LAN access enabled and a simulated tablet viewer.
// This file is discovered by run-mjs-tests.cjs, so the release CI cannot skip this regression.
process.env.F099_TABLET_VIEWER = '1';
await import('./installedApi099.test.mjs');
