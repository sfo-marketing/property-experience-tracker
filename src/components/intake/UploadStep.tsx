import { useRef } from 'react';

interface UploadStepProps {
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
}

export function UploadStep({ onFileSelected, onLoadSample }: UploadStepProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
  }

  return (
    <>
      <div
        style={{
          fontSize: 13,
          color: 'var(--color-dark-blue-grey)',
          marginBottom: 16,
        }}
      >
        Accepted formats: <strong>.csv</strong> or <strong>.xlsx</strong>
      </div>

      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        style={{
          border: '2px dashed var(--color-light-blue-grey)',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--color-white)',
          padding: '56px 32px',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 15, color: 'var(--color-fg)', marginBottom: 4 }}>Drag a file here, or</div>
        <input ref={inputRef} type="file" accept=".csv,.xlsx" style={{ display: 'none' }} onChange={handleFileInput} />
        <button
          style={{
            background: 'var(--color-dark-blue)',
            color: '#fff',
            border: 'none',
            padding: '10px 22px',
            borderRadius: 4,
            font: '600 14px var(--font-sans)',
            cursor: 'pointer',
            marginRight: 8,
          }}
          onClick={() => inputRef.current?.click()}
        >
          Choose file
        </button>
        <button
          style={{
            background: 'transparent',
            color: 'var(--color-dark-blue)',
            border: '1.5px solid var(--color-dark-blue)',
            padding: '10px 22px',
            borderRadius: 4,
            font: '600 14px var(--font-sans)',
            cursor: 'pointer',
          }}
          onClick={onLoadSample}
        >
          Load sample file
        </button>
      </div>
    </>
  );
}
