import {
  UtensilsCrossed,
  MessageCircle,
  Bell,
  ShoppingBag,
  ExternalLink,
} from 'lucide-react';

export const isLightHex = (hex?: string): boolean => {
  if (!hex || typeof hex !== 'string') return false;
  let c = hex.replace('#', '').trim();
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  if (c.length !== 6) return false;
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 185;
};

export const renderAdminButtonIcon = (type: string, size = 14) => {
  if (type === 'whatsapp') return <MessageCircle size={size} />;
  if (type === 'call_waiter') return <Bell size={size} />;
  if (type === 'zomato') return <UtensilsCrossed size={size} />;
  if (type === 'swiggy') return <ShoppingBag size={size} />;
  return <ExternalLink size={size} />;
};
