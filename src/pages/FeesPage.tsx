import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { CreditCard, Printer, Receipt } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { showToast } from '../app/uiSlice';
import { formatCurrency } from '../lib/permissions';
import { PageHeader, StatusText } from '../components/ui/PageHeader';
import { Modal } from '../components/ui/Modal';

export function FeesPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('All');
  const [receiptInvoice, setReceiptInvoice] = useState<Record<string, unknown> | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['entity', 'fees'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/fees'),
  });

  const payMutation = useMutation({
    mutationFn: (invoice: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>(`/api/fees/${String(invoice.id)}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid || 0)),
          method: 'Campus Portal Transfer',
        }),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'fees'] });
      setReceiptInvoice(updated);
      dispatch(showToast({ message: `Payment recorded for ${String(updated.invoiceNo)}.`, kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const rows = data?.items || [];
  const filtered = rows.filter((r) => statusFilter === 'All' || String(r.status) === statusFilter);
  const billed = rows.reduce((a, r) => a + Number(r.amount || 0), 0);
  const collected = rows.reduce((a, r) => a + Number(r.paid || 0), 0);
  const due = Math.max(0, billed - collected);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Campus Finance Ledger"
        title="Fees & Payment Receipts"
        description="Review tuition invoices, settle remaining balances, and generate clean printable payment receipts."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Billed</p>
          <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">{formatCurrency(billed)}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">{rows.length} invoices</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Collected</p>
          <p className="mt-1 font-display text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">{formatCurrency(collected)}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {billed ? Math.round((collected / billed) * 100) : 0}% realization
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Outstanding Balance</p>
          <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">{formatCurrency(due)}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Across open accounts</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {['All', 'Paid', 'Partial', 'Overdue'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{filtered.length} invoices</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/50 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Invoice</th>
                <th className="px-4 py-3 text-left font-medium">Student</th>
                <th className="px-4 py-3 text-left font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 text-right font-medium">Paid</th>
                <th className="px-4 py-3 text-left font-medium">Due Date</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr><td colSpan={8} className="p-6 text-center text-xs text-slate-500">Loading ledger…</td></tr>
              ) : (
                filtered.map((inv) => {
                  const balance = Math.max(0, Number(inv.amount || 0) - Number(inv.paid || 0));
                  return (
                    <tr key={String(inv.id)} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">{String(inv.invoiceNo)}</td>
                      <td className="px-4 py-3 text-slate-900 dark:text-white font-medium">{String(inv.studentName)}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{String(inv.category)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(Number(inv.amount || 0))}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(Number(inv.paid || 0))}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">{String(inv.dueDate)}</td>
                      <td className="px-4 py-3"><StatusText value={String(inv.status)} /></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {balance > 0 && (
                            <button
                              type="button"
                              disabled={payMutation.isPending}
                              onClick={() => payMutation.mutate(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer whitespace-nowrap"
                            >
                              <CreditCard className="w-3 h-3" />
                              Settle
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setReceiptInvoice(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            <Receipt className="w-3 h-3" />
                            Receipt
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(receiptInvoice)} onClose={() => setReceiptInvoice(null)} title="Payment Receipt">
        {receiptInvoice && (
          <div className="space-y-5">
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-6 space-y-4 bg-white dark:bg-slate-950">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <p className="font-display text-lg font-bold text-slate-900 dark:text-white">Scholaris</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Official Fee Statement & Receipt</p>
                </div>
                <div className="text-right font-mono text-xs">
                  <p className="text-slate-900 dark:text-white font-semibold">{String(receiptInvoice.invoiceNo)}</p>
                  <p className="text-slate-500">
                    {String(
                      receiptInvoice.receiptNo ||
                        (receiptInvoice.status === 'Paid' ? 'RECEIPT-ISSUED' : 'STATEMENT-DUE')
                    )}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Student</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">{String(receiptInvoice.studentName)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Section</dt>
                  <dd className="font-mono text-slate-900 dark:text-white mt-0.5">{String(receiptInvoice.classSection || '—')}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Fee Category</dt>
                  <dd className="text-slate-900 dark:text-white mt-0.5">{String(receiptInvoice.category)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                  <dd className="mt-0.5"><StatusText value={String(receiptInvoice.status)} /></dd>
                </div>
              </dl>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Total Billed</span>
                  <span className="font-mono tabular-nums">{formatCurrency(Number(receiptInvoice.amount || 0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Amount Paid</span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(Number(receiptInvoice.paid || 0))}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800 font-semibold">
                  <span>Balance Remaining</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(Math.max(0, Number(receiptInvoice.amount || 0) - Number(receiptInvoice.paid || 0)))}
                  </span>
                </div>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
