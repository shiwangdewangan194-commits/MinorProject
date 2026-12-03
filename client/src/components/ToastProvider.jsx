import { Toaster } from 'react-hot-toast';

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={8}
      toastOptions={{
        duration: 4000,
        style: {
          background: '#FFFFFF',
          color: '#1B2A41',
          border: '1px solid #DDE3EA',
          borderRadius: '1rem',
          padding: '12px 16px',
          fontSize: '0.875rem',
          fontWeight: '500',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        },
        success: {
          iconTheme: {
            primary: '#059669',
            secondary: '#FFFFFF',
          },
          style: {
            borderLeft: '4px solid #059669',
          },
        },
        error: {
          iconTheme: {
            primary: '#E11D48',
            secondary: '#FFFFFF',
          },
          style: {
            borderLeft: '4px solid #E11D48',
          },
        },
        ariaProps: {
          role: 'status',
          'aria-live': 'polite',
        },
      }}
    />
  );
}
