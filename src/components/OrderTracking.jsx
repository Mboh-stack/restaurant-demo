import { useEffect, useState } from "react";
import { deliveryInfo } from "../data";

const STAGES = [
  { key: "confirmed", label: "Confirmed", icon: "✅" },
  { key: "preparing", label: "Preparing", icon: "👨‍🍳" },
  { key: "delivery", label: "Out for delivery", icon: "🛵" },
  { key: "delivered", label: "Delivered", icon: "🎉" },
];

// Compressed demo timing — a real delivery takes 25-35 min, this prototype
// runs the full flow in ~17s so a usability test doesn't have to wait.
const CONFIRMED_MS = 1000;
const PREPARING_MS = 6000;
const DELIVERY_MS = 10000;
const TRACKED_MS = PREPARING_MS + DELIVERY_MS;

export default function OrderTracking({ cart, orderNumber, orderTime, total, onFinish }) {
  const [stageIndex, setStageIndex] = useState(0);
  const [etaSeconds, setEtaSeconds] = useState(deliveryInfo.etaMax * 60);

  useEffect(() => {
    const toPreparing = setTimeout(() => setStageIndex(1), CONFIRMED_MS);
    const toDelivery = setTimeout(() => setStageIndex(2), CONFIRMED_MS + PREPARING_MS);
    const toDelivered = setTimeout(() => setStageIndex(3), CONFIRMED_MS + TRACKED_MS);
    return () => {
      clearTimeout(toPreparing);
      clearTimeout(toDelivery);
      clearTimeout(toDelivered);
    };
  }, []);

  useEffect(() => {
    if (stageIndex < 1 || stageIndex > 2) return;
    const start = Date.now();
    const startElapsed = stageIndex === 1 ? 0 : PREPARING_MS;
    const tick = setInterval(() => {
      const elapsed = Math.min(startElapsed + (Date.now() - start), TRACKED_MS);
      const remaining = Math.max(0, deliveryInfo.etaMax * 60 * (1 - elapsed / TRACKED_MS));
      setEtaSeconds(Math.round(remaining));
    }, 200);
    return () => clearInterval(tick);
  }, [stageIndex]);

  const routeProgress =
    stageIndex < 2 ? 0 : stageIndex === 2 ? Math.min(1, 1 - etaSeconds / (deliveryInfo.etaMax * 60)) : 1;

  const mm = String(Math.floor(etaSeconds / 60)).padStart(2, "0");
  const ss = String(etaSeconds % 60).padStart(2, "0");

  const formattedTime = orderTime.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="modal-step modal-step-centered tracking-step">
      <p className="success-meta">Order {orderNumber} · {formattedTime}</p>

      <ol className="tracking-timeline">
        {STAGES.map((s, i) => (
          <li
            key={s.key}
            className={`tracking-stage ${i < stageIndex ? "done" : ""} ${i === stageIndex ? "active" : ""}`}
          >
            <span className="tracking-stage-icon">{i < stageIndex ? "✓" : s.icon}</span>
            <span className="tracking-stage-label">{s.label}</span>
          </li>
        ))}
      </ol>

      {stageIndex < 3 ? (
        <>
          <div className="tracking-route">
            <div className="tracking-route-bar" style={{ width: `${routeProgress * 100}%` }} />
            <span className="tracking-route-scooter" style={{ left: `${routeProgress * 100}%` }}>🛵</span>
          </div>
          <p className="tracking-eta">
            Arriving in <strong>{mm}:{ss}</strong>
          </p>
        </>
      ) : (
        <>
          <h2 className="success-title">Delivered!</h2>
          <ul className="modal-item-list modal-item-list--receipt">
            {cart.map((item, i) => (
              <li key={i} className="modal-item-row">
                <span className="modal-item-emoji">{item.emoji}</span>
                <span className="modal-item-name">{item.name}</span>
                <span className="modal-item-qty">x{item.quantity}</span>
                <span className="modal-item-price">€{(item.price * item.quantity).toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="modal-totals">
            <div className="modal-totals-row modal-totals-total">
              <span>Total paid</span><span>€{total.toFixed(2)}</span>
            </div>
          </div>
          <button className="modal-btn-primary modal-btn-full" onClick={onFinish}>
            Start New Order
          </button>
        </>
      )}
    </div>
  );
}
