interface AppErrorAlertProps {
  klaida: string | null;
  onClose: () => void;
}

export function AppErrorAlert({
  klaida,
  onClose
}: AppErrorAlertProps) {
  if (!klaida) return null;

  return (
    <div className="error" role="alert">
      <span>{klaida}</span>
      <button type="button" onClick={onClose}>
        Uždaryti
      </button>
    </div>
  );
}
