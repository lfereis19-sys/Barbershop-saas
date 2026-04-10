const STATUS_MAP = {
  pending:     { label: 'Pendente',    cls: 'bg-yellow-100 text-yellow-800' },
  confirmed:   { label: 'Confirmado',  cls: 'bg-blue-100 text-blue-800' },
  in_progress: { label: 'Em andamento',cls: 'bg-purple-100 text-purple-800' },
  completed:   { label: 'Concluído',   cls: 'bg-green-100 text-green-800' },
  cancelled:   { label: 'Cancelado',   cls: 'bg-red-100 text-red-800' },
  no_show:     { label: 'Não compareceu', cls: 'bg-gray-100 text-gray-600' },
};

export default function StatusBadge({ status }) {
  const { label, cls } = STATUS_MAP[status] || { label: status, cls: 'bg-gray-100 text-gray-600' };
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cls}`}>{label}</span>;
}
