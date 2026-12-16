import { useState } from 'react';
import QRCode from 'react-qr-code';

import type { ApprovedManualMethod } from './balancePaymentMethods';

type Method = ApprovedManualMethod & { legacy?: boolean };

export function safeReceivingLink(value?: string | null): string {
  if (!value) {
    return '';
  }

  try {
    const url = new URL(value);

    if (url.protocol === 'https:' && url.hostname && !url.username && !url.password) {
      return value;
    }

    if (url.protocol === 'upi:' && url.hostname === 'pay') {
      return value;
    }
  } catch {
    // Invalid merchant-provided link; never log the URL.
  }

  return '';
}

function upiIdentifier(link?: string | null): string {
  try {
    return new URL(link || '').searchParams.get('pa') || '';
  } catch {
    return '';
  }
}

/** docs/fiza-offline-tracking-payment-methods-v1.md: preserve merchant order; legacy UPI fallback only. */
export function receivingMethods(
  raw: unknown,
  legacyLink?: string,
  redirectLink?: string
): Method[] {
  const methods: Method[] = Array.isArray(raw)
    ? raw.filter((method) => {
        if (!method || typeof method.display_name !== 'string') {
          return false;
        }

        const mode = method.payment_mode;

        return (
          (!mode || ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD_SWIPE', 'OTHER'].includes(mode)) &&
          Boolean(
            method.payment_identifier ||
              safeReceivingLink(method.payment_link) ||
              safeReceivingLink(method.qr_preview_url).startsWith('https:')
          )
        );
      })
    : [];
  const link = safeReceivingLink(legacyLink) || safeReceivingLink(redirectLink);

  if (!link) {
    return methods;
  }

  const id = upiIdentifier(link);
  const duplicate = methods.some(
    (method) =>
      method.payment_link === link ||
      (id &&
        (method.payment_identifier?.trim().toLowerCase() === id.toLowerCase() ||
          upiIdentifier(method.payment_link).toLowerCase() === id.toLowerCase()))
  );

  return duplicate
    ? methods
    : [
        ...methods,
        {
          display_name: id || link.startsWith('upi:') ? 'UPI payment' : 'Business payment link',
          payment_mode: id || link.startsWith('upi:') ? 'UPI' : undefined,
          payment_identifier: id,
          payment_link: link,
          preferred_instruction: 'QR',
          legacy: true,
        },
      ];
}

function MethodCard({ method, open }: { method: Method; open: boolean }) {
  const [qrFailed, setQrFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const qr = safeReceivingLink(method.qr_preview_url);
  const link = safeReceivingLink(method.payment_link);
  const identifier = method.payment_identifier || '';
  const blocks = [
    {
      key: 'QR',
      available: Boolean(
        (qr.startsWith('https:') && !qrFailed) || (method.legacy && link.startsWith('upi:'))
      ),
    },
    { key: 'IDENTIFIER', available: Boolean(identifier) },
    { key: 'LINK', available: Boolean(link) },
  ].filter((block) => block.available);
  const preferred = method.preferred_instruction;

  blocks.sort((a, b) => Number(b.key === preferred) - Number(a.key === preferred));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(identifier);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <details open={open || undefined} className="rounded-2xl border border-[#EEEAF1] bg-white p-3">
      <summary className="cursor-pointer text-sm font-extrabold text-[#322B36]">
        {method.display_name}
        {method.provider_label && (
          <span className="ml-2 text-xs font-normal text-[#817A86]">{method.provider_label}</span>
        )}
      </summary>
      <div className="mt-3 space-y-3">
        {blocks.map(({ key }) => {
          if (key === 'QR') {
            return (
              <div key={key} className="mx-auto w-fit rounded-xl border border-[#EEEAF1] p-3">
                {qr.startsWith('https:') && !qrFailed ? (
                  <img
                    src={qr}
                    alt={`Payment QR for ${method.display_name}`}
                    className="h-36 w-36 object-contain"
                    onError={() => {
                      setQrFailed(true);
                      console.debug('DARZEE_FIZA_PAYMENT_QR_UNAVAILABLE');
                    }}
                  />
                ) : (
                  <QRCode value={link} size={124} />
                )}
              </div>
            );
          }

          if (key === 'IDENTIFIER') {
            return (
              <button
                key={key}
                type="button"
                onClick={() => void copy()}
                className="w-full break-all rounded-xl bg-[#F7F5F8] p-2 text-left text-xs font-bold text-[#625A67]"
              >
                {identifier} · {copied ? 'Copied' : 'Copy'}
              </button>
            );
          }

          return (
            <a
              key={key}
              href={link}
              target={link.startsWith('https:') ? '_blank' : undefined}
              rel="noopener noreferrer"
              className="block rounded-xl bg-[#5F3055] px-4 py-3 text-center text-sm font-extrabold text-white"
            >
              {link.startsWith('upi:') ? 'Open UPI app' : 'Open payment link'}
            </a>
          );
        })}
        {qrFailed && (
          <p className="text-xs text-[#817A86]">QR unavailable. Refresh or contact the business.</p>
        )}
      </div>
    </details>
  );
}

export default function ManualPaymentMethods({ methods }: { methods: Method[] }) {
  if (!methods.length) {
    return (
      <p className="mt-3 text-sm text-[#817A86]">
        Please contact the business for payment details.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      {methods.map((method, index) => (
        <MethodCard
          key={`${method.display_name}-${index}-${method.qr_preview_url || ''}`}
          method={method}
          open={methods.length === 1}
        />
      ))}
      <p className="text-xs leading-5 text-[#817A86]">
        Your balance will update after the business confirms receipt of your payment.
      </p>
    </div>
  );
}
