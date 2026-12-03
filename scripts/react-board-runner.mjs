import * as React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import ts from 'typescript';

const sampleTickets = [
  { id: 'T-18', title: 'Printer offline', resolved: false },
  { id: 'T-24', title: 'Billing notice', resolved: false },
  { id: 'T-31', title: 'VPN access', resolved: true },
];

const alternateTickets = [
  { id: 'Q-01', title: 'Monitor flickers', resolved: true },
  { id: 'Q-02', title: 'Research access', resolved: false },
];

function guardLoops(context) {
  const { factory } = context;
  function withBudget(body) {
    const guard = factory.createExpressionStatement(
      factory.createCallExpression(
        factory.createIdentifier('__checkReactBoardBudget'),
        undefined,
        [],
      ),
    );
    return ts.isBlock(body)
      ? factory.updateBlock(body, [guard, ...body.statements])
      : factory.createBlock([guard, body], true);
  }

  function visit(node) {
    const child = ts.visitEachChild(node, visit, context);
    if (ts.isForStatement(child))
      return factory.updateForStatement(
        child,
        child.initializer,
        child.condition,
        child.incrementor,
        withBudget(child.statement),
      );
    if (ts.isForOfStatement(child))
      return factory.updateForOfStatement(
        child,
        child.awaitModifier,
        child.initializer,
        child.expression,
        withBudget(child.statement),
      );
    if (ts.isForInStatement(child))
      return factory.updateForInStatement(
        child,
        child.initializer,
        child.expression,
        withBudget(child.statement),
      );
    if (ts.isWhileStatement(child))
      return factory.updateWhileStatement(child, child.expression, withBudget(child.statement));
    if (ts.isDoStatement(child))
      return factory.updateDoStatement(child, withBudget(child.statement), child.expression);
    return child;
  }

  return (sourceFile) => ts.visitNode(sourceFile, visit);
}

function compile(source, checkBudget) {
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: 'ticket-board.jsx',
    compilerOptions: {
      allowJs: true,
      jsx: ts.JsxEmit.React,
      target: ts.ScriptTarget.ES2022,
    },
    reportDiagnostics: true,
    transformers: { before: [guardLoops] },
  });
  const error = diagnostics?.find((item) => item.category === ts.DiagnosticCategory.Error);
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));

  const TicketBoard = new Function(
    'React',
    '__checkReactBoardBudget',
    '"use strict";\n' +
      outputText +
      '\nreturn typeof TicketBoard === "function" ? TicketBoard : null;',
  )(React, checkBudget);
  if (!TicketBoard) throw new Error('Define a TicketBoard component.');
  return TicketBoard;
}

const paint = () => new Promise((resolve) => setTimeout(resolve, 32));
const row = (id) => document.querySelector('[data-ticket-id="' + id + '"]');
const status = (id) => row(id)?.querySelector('[data-ticket-status]')?.textContent.trim();
const rows = () => document.querySelectorAll('[data-ticket-id]');
const action = (id) => row(id)?.querySelector('button');

async function search(value) {
  const input = document.querySelector('input[type="search"][aria-label="Search tickets"]');
  if (!input) return false;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await paint();
  return true;
}

async function clickTicket(id, label) {
  const button = action(id);
  if (button?.textContent.trim() !== label) return false;
  button.click();
  await paint();
  return true;
}

function hasTickets(tickets) {
  return (
    rows().length === tickets.length &&
    tickets.every(
      (ticket) =>
        row(ticket.id)?.textContent.includes(ticket.title) &&
        status(ticket.id) === (ticket.resolved ? 'Resolved' : 'Open'),
    )
  );
}

async function check(render) {
  render(sampleTickets);
  const initial = hasTickets(sampleTickets);
  const filter = (await search('  pRiNtEr  ')) && rows().length === 1 && !!row('T-18');
  const noResults =
    (await search('no such subject')) &&
    rows().length === 0 &&
    document.querySelector('[role="status"]')?.textContent.trim() === 'No tickets match.';

  render(sampleTickets);
  const resolve =
    (await clickTicket('T-18', 'Resolve')) &&
    status('T-18') === 'Resolved' &&
    status('T-24') === 'Open' &&
    (await search('billing')) &&
    !row('T-18') &&
    (await search('')) &&
    status('T-18') === 'Resolved';

  render(sampleTickets);
  const reopen =
    (await clickTicket('T-31', 'Reopen')) &&
    status('T-31') === 'Open' &&
    action('T-31')?.textContent.trim() === 'Resolve';

  render(alternateTickets);
  const alternate =
    hasTickets(alternateTickets) &&
    (await search('mONitor')) &&
    rows().length === 1 &&
    !!row('Q-01') &&
    (await clickTicket('Q-01', 'Reopen')) &&
    status('Q-01') === 'Open';

  render(sampleTickets);
  return [initial, filter, noResults, resolve, reopen, alternate].map(Boolean);
}

window.addEventListener('message', async function run(event) {
  const port = event.ports[0];
  const data = event.data;
  if (
    event.source !== parent ||
    !port ||
    typeof data?.source !== 'string' ||
    data.source.length > 12_000 ||
    (data.mode !== 'preview' && data.mode !== 'check')
  )
    return;
  window.removeEventListener('message', run);

  const send = port.postMessage.bind(port);
  const finish = (result) => {
    send(result);
    port.close();
  };

  try {
    let steps = 0;
    const resetBudget = () => {
      steps = 0;
    };
    const checkBudget = () => {
      if (++steps > 50_000)
        throw new Error('A loop ran too many times. Check where it should stop.');
    };
    document.addEventListener('input', resetBudget, true);
    document.addEventListener('click', resetBudget, true);

    const TicketBoard = compile(data.source, checkBudget);
    let reactError = null;
    let runNumber = 0;
    const root = createRoot(document.getElementById('root'), {
      onUncaughtError(error) {
        reactError = error;
      },
    });
    function render(tickets) {
      resetBudget();
      reactError = null;
      const initialTickets = tickets.map((ticket) => ({ ...ticket }));
      flushSync(() =>
        root.render(React.createElement(TicketBoard, { initialTickets, key: ++runNumber })),
      );
      if (reactError) throw reactError;
    }
    if (data.mode === 'preview') {
      render(sampleTickets);
      finish({});
    } else {
      finish({ checks: await check(render) });
    }
  } catch (error) {
    finish({ error: String(error?.message ?? error).slice(0, 1500) });
  }
});
