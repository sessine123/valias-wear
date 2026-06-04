import emailjs from '@emailjs/browser';

const SERVICE_ID     = 'service_k7h5ot9';
const TEMPLATE_ADMIN = 'template_cp1edb8';
const TEMPLATE_STATUS = 'template_3ozccaq';
const PUBLIC_KEY     = 'y0j3myGwoZ4V01k1G';

function formatItems(items) {
  return items
    .map((i) => `- ${i.name} | Size: ${i.size} | Qty: ${i.qty} | $${(i.price * i.qty).toFixed(2)}`)
    .join('\n');
}

function buildParams(order) {
  const payLabel = order.paymentMethod === 'whish' ? 'Whish (online)' : 'Cash on Delivery';
  const now = new Date().toLocaleString();
  const origin = window.location.origin;
  return {
    name: order.customer,
    email: order.customerEmail || '',
    message: formatItems(order.items),
    time: now,
    reply_to: order.customerEmail || '',
    order_id: String(order.id),
    customer_name: order.customer,
    customer_email: order.customerEmail || 'N/A',
    customer_phone: order.phone || 'N/A',
    order_items: formatItems(order.items),
    order_total: `$${order.total.toFixed(2)}`,
    payment_method: payLabel,
    delivery_note: order.delivery?.locNote || 'N/A',
    maps_link: order.delivery?.locLat
      ? `https://maps.google.com/?q=${order.delivery.locLat},${order.delivery.locLng}`
      : 'N/A',
    order_date: order.date,
    status_message: '',
    admin_link: `${origin}/admin/orders`,
    tracking_link: `${origin}/track/${order.id}`,
  };
}

// Called when order is placed — notifies Valia and sends confirmation to customer
export async function sendOrderEmails(order) {
  const params = buildParams(order);

  try {
    await emailjs.send(SERVICE_ID, TEMPLATE_ADMIN, {
      ...params,
      to_email: 'Valiaswear@gmail.com',
      to_name: "Valia's Wear",
    }, { publicKey: PUBLIC_KEY });
  } catch (err) {
    console.error('Admin notification failed:', err);
  }

  if (order.customerEmail) {
    try {
      await emailjs.send(SERVICE_ID, TEMPLATE_STATUS, {
        ...params,
        to_email: order.customerEmail,
        to_name: order.customer,
        status_message: `received! Track your order here: ${params.tracking_link}`,
        message: `received! Track your order here: ${params.tracking_link}`,
      }, { publicKey: PUBLIC_KEY });
    } catch (err) {
      console.error('Customer confirmation email failed:', err);
    }
  }
}

export async function sendPasswordResetEmail(email, name, code) {
  try {
    await emailjs.send(SERVICE_ID, TEMPLATE_STATUS, {
      to_email: email,
      to_name: name || 'Customer',
      name: name || 'Customer',
      email,
      reply_to: email,
      message: `Your reset code is: ${code}  (expires in 15 minutes)`,
      status_message: `Your reset code is: ${code}  (expires in 15 minutes)`,
      order_id: '', customer_name: name || 'Customer', customer_email: email,
      customer_phone: 'N/A', order_items: '', order_total: '', payment_method: '',
      delivery_note: '', maps_link: '', order_date: new Date().toLocaleDateString(),
      admin_link: '', tracking_link: '', time: new Date().toLocaleString(),
    }, { publicKey: PUBLIC_KEY });
    return { success: true };
  } catch (err) {
    console.error('Password reset email failed:', err);
    return { error: 'Failed to send email.' };
  }
}

// Called when admin changes status — notifies the customer
export async function sendStatusEmail(order, newStatus) {
  if (!order.customerEmail) return;
  const statusMessages = {
    accepted:   'accepted! We will contact you for delivery.',
    delivering: 'on its way! Your order is out for delivery.',
    delivered:  'delivered! We hope you enjoy it.',
    rejected:   'rejected. Please contact us for more info.',
  };
  const msg = statusMessages[newStatus];
  if (!msg) return;

  const params = buildParams(order);
  try {
    await emailjs.send(SERVICE_ID, TEMPLATE_STATUS, {
      ...params,
      to_email: order.customerEmail,
      to_name: order.customer,
      status_message: msg,
      message: msg,
    }, { publicKey: PUBLIC_KEY });
  } catch (err) {
    console.error('Status email failed:', err);
  }
}
