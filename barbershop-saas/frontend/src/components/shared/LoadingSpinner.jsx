export default function LoadingSpinner({ fullscreen = false, size = 'md' }) {
  const sizes = { sm: 'h-5 w-5', md: 'h-8 w-8', lg: 'h-12 w-12' };
  const spinner = (
    <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-yellow-500 ${sizes[size]}`} />
  );
  if (fullscreen) {
    return (
      <div className="fixed inset-0 bg-dark-900 flex flex-col items-center justify-center z-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full border-4 border-gray-700 border-t-yellow-500 h-14 w-14" />
          <span className="text-gray-400 text-sm">Carregando...</span>
        </div>
      </div>
    );
  }
  return spinner;
}
