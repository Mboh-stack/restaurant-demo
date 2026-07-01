# Spec — Live Order Tracking

## Problème

Aujourd'hui, une fois le paiement validé, l'utilisateur atterrit sur un écran
statique "Payment Successful!" et n'a aucune visibilité sur ce qu'il se passe
ensuite. Sur une app de livraison, ce moment (entre la commande et la
réception) est l'un des plus anxiogènes du parcours — l'utilisateur veut
savoir : c'est pris en compte ? c'est en préparation ? le livreur est parti ?
dans combien de temps j'ai à manger ?

## Objectif

Remplacer l'étape statique de succès par une **timeline de suivi en direct**,
simulée côté client (pas de vrai backend), qui avance automatiquement à
travers 4 étapes et affiche un compte à rebours d'ETA cohérent avec le badge
déjà présent dans le header (`Delivery in {etaMin}–{etaMax} min`).

## Parcours utilisateur

1. L'utilisateur paie (flux existant : summary → card → processing, inchangé).
2. Juste après `processing`, au lieu de `success`, l'app affiche l'écran de
   suivi avec la timeline sur son **1ère étape : Confirmée**.
3. Automatiquement, sans action utilisateur :
   - **Confirmée** → **En préparation** (quasi immédiat)
   - **En préparation** → **En livraison** (le livreur part)
   - **En livraison** → **Livrée**
4. Un compte à rebours ETA (mm:ss) décroît en continu pendant les étapes
   "En préparation" et "En livraison", jusqu'à atteindre 0 à la livraison.
5. Une barre de progression avec une icône 🛵 se déplace de gauche à droite
   pour visualiser l'avancement global de la commande.
6. À l'étape **Livrée**, l'écran affiche le reçu final (items + total, réutilisé
   depuis l'ancien écran "success") et le bouton **Start New Order**.

## Étapes de la timeline

| # | Clé | Label | Icône |
|---|-----|-------|-------|
| 1 | `confirmed` | Confirmed | ✅ |
| 2 | `preparing` | Preparing | 👨‍🍳 |
| 3 | `delivery`  | Out for delivery | 🛵 |
| 4 | `delivered` | Delivered | 🎉 |

Chaque étape passée est cochée, l'étape active est mise en avant (pulsation),
les étapes futures sont grisées — même logique visuelle que les autres
composants de l'app (ex. `.eta-dot` pulse déjà utilisé dans le header).

## Timing (prototype de test utilisateur)

Un vrai livreur met 25–35 min ; on ne peut pas faire attendre un testeur ce
temps-là. Le prototype **compresse le temps réel** tout en gardant l'ETA
affichée cohérente avec `deliveryInfo` (`src/data.js`) :

- `confirmed` : affichée ~1s puis passe automatiquement à `preparing`.
- `preparing` : ~6s réelles.
- `delivery` : ~10s réelles.
- Total ≈ 17s pour parcourir tout le flux — suffisant pour un test utilisateur,
  trop court pour être une simulation réaliste (ce n'est pas l'objectif ici).

Le compte à rebours ETA part de `deliveryInfo.etaMax` (35 min) au début de
`preparing`, et décroît linéairement jusqu'à 0 à la fin de `delivery`.

## Cas limites considérés

- **Fermeture du modal en cours de route** : non gérée dans ce prototype — le
  modal de suivi ne peut pas être fermé avant `delivered` (cohérent avec le
  comportement actuel de l'étape `processing`, qui bloque déjà la fermeture).
- **Rafraîchissement de page** : l'état n'est pas persisté (pas de backend) ;
  un refresh reset le flux. Acceptable pour un prototype de test utilisateur,
  documenté comme non-goal.
- **Panier vide / erreurs de paiement** : hors scope, gérés par les étapes
  existantes (`summary`, `card`) qui ne changent pas.

## Non-goals

- Pas de vraie carte / géolocalisation — juste une barre de progression
  stylisée avec une icône qui se déplace.
- Pas de notifications push ni de websocket — tout est simulé en local avec
  `setInterval`/`setTimeout` React.
- Pas de persistance de commande (pas de vrai historique de commandes).

## Fichiers impactés

- `src/components/PaymentModal.jsx` : l'étape `success` devient `tracking`,
  qui rend le nouveau composant `OrderTracking`.
- `src/components/OrderTracking.jsx` *(nouveau)* : gère les timers, la
  timeline, le countdown ETA, la barre de progression, et l'écran de reçu final.
- `src/App.css` : nouvelles classes pour la timeline et la barre de
  progression, en réutilisant les tokens de design existants (teal `#00c1b2`,
  dark `#1a271f`, gris `#9aaba0`/`#6b7c71`).
