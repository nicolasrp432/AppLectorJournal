import { type Account } from './lectorlab';
import { type Period } from './subscriptionPreview';

export type Membership = {
  ref: string;
  period: Period;
  status:
    | 'active'
    | 'incomplete'
    | 'incomplete_expired'
    | 'past_due'
    | 'canceled'
    | 'unpaid'
    | 'paused';
  paid_until: string | null;
  changed_at: number;
  ending: boolean;
  scheduled: boolean;
  syncing: boolean;
};
export type Invoice = {
  date: number;
  number: string | null;
  amount: number;
  status: 'paid' | 'open' | 'void' | 'uncollectible';
  url: string;
};
export type BillingAction = 'manage' | 'payment' | 'cancel' | 'change' | 'invoices';
export function stripeDestination(url: unknown, kind: 'portal' | 'invoice') {
  if (typeof url !== 'string') return null;
  const pattern =
    kind === 'invoice'
      ? /^https:\/\/invoice\.stripe\.com\/i\/[^\s\\]+$/
      : /^https:\/\/billing\.stripe\.com\/p\/session(?:\?|\/)[^\s\\]+$/;
  return pattern.test(url) ? url : null;
}
export function archived(p: Membership) {
  return p.status === 'canceled' || p.status === 'incomplete_expired';
}
export function displayDate(iso: string | number) {
  return new Date(typeof iso === 'number' ? iso * 1000 : iso).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
export function membershipDetails(account: Account, plan?: Membership) {
  if (plan) {
    const changing = plan.syncing;
    const paid = plan.status === 'active' && !!plan.paid_until && account.origin === 'subscription';
    const date = plan.paid_until ? displayDate(plan.paid_until) : '';
    return {
      title: plan.period === 'monthly' ? 'Premium mensual' : 'Premium anual',
      note: changing
        ? 'Estamos sincronizando tu plan con Stripe.'
        : !paid
          ? 'Revisa el estado del pago en Stripe para confirmar tu acceso.'
          : plan.ending
            ? 'Acceso hasta el ' + date + '. La renovación está cancelada.'
            : plan.scheduled
              ? 'Cambio de modalidad previsto para el ' + date + '.'
              : 'Próxima renovación el ' + date + '.',
      canChange: paid && !changing && !plan.ending && !plan.scheduled,
      canCancel:
        !changing &&
        !plan.ending &&
        ['active', 'past_due', 'unpaid', 'paused'].includes(plan.status),
    };
  }
  const expires = account.expires_at ? displayDate(account.expires_at) : null;
  if (account.origin === 'trial' || account.origin === 'book')
    return {
      title: account.origin === 'book' ? 'Premium con tu libro' : 'Prueba de Premium',
      note: 'Termina el ' + expires + '. Sin renovación automática.',
    };
  if (account.origin === 'subscription')
    return {
      title: 'LectorApp Premium',
      note: expires ? 'Acceso hasta el ' + expires + '.' : 'Tu acceso Premium está activo.',
    };
  return {
    title: 'Plan gratuito',
    note: 'Puedes seguir practicando. Tu progreso, tus monedas y tus recompensas se conservan.',
  };
}
