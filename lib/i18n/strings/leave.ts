export const leaveEn = {
  header: {
    eyebrow: "Time off",
    title: "Leave",
    subtitle:
      "Ask for time off with clear dates. HR and management approve requests here.",
  },
  types: {
    annual: "Annual leave",
    sick: "Sick leave",
    personal: "Personal leave",
    unpaid: "Unpaid leave",
    other: "Other",
  },
  statuses: {
    pending: "Pending",
    approved: "Approved",
    declined: "Declined",
    cancelled: "Cancelled",
  },
  range: {
    range: "{from} → {to}",
    rangeWithDays: "{range} · {daysText}",
    day: "{days} day",
    days: "{days} days",
  },
  approvals: {
    title: "Approvals",
    waiting: "{count} waiting",
    description:
      "Requests from the team for HR and management to decide. Your own requests are not here — someone else has to decide those.",
    empty: "Nothing waiting. All caught up.",
    staffFallback: "Staff",
    formerStaff: "Former staff",
    sent: "Sent {date}",
    noteLabel: "Note for your decision (optional)",
    notePlaceholder: "Note (optional)",
    approve: "Approve",
    decline: "Decline",
    approvedToast: "Leave approved.",
    declinedToast: "Leave declined.",
  },
  onLeave: {
    title: "Who is on leave",
    today: "On leave today",
    todayEmpty: "Nobody is on approved leave today.",
    upcoming: "Upcoming approved leave",
    upcomingEmpty: "No approved leave coming up.",
  },
  form: {
    title: "Request leave",
    typeLabel: "Type of leave",
    from: "From",
    to: "To",
    reasonLabel: "Reason (optional)",
    reasonPlaceholder: "Anything HR should know?",
    submit: "Send request",
    submitting: "Sending…",
    signedInAs:
      "Signed in as {name}. Your request goes to HR and management to approve.",
    pickBothDates: "Pick both a From date and a To date.",
    rangeError:
      "Your To date must be the same day as your From date, or after it.",
    sentToast: "Leave request sent — HR and management can see it now.",
  },
  mine: {
    title: "My requests",
    empty: "You have not asked for leave yet. Your requests will show here.",
    sent: "Sent {date}",
    cancel: "Cancel request",
    cancelConfirm: "Cancel your leave request for {range}?",
    cancelledToast: "Leave request cancelled.",
    decidedBy: "{status} by {name}",
  },
};

export const leaveFr: typeof leaveEn = {
  header: {
    eyebrow: "Congés",
    title: "Congés",
    subtitle:
      "Demandez vos congés avec des dates claires. Les RH et la direction valident les demandes ici.",
  },
  types: {
    annual: "Congé annuel",
    sick: "Maladie",
    personal: "Personnel",
    unpaid: "Sans solde",
    other: "Autre",
  },
  statuses: {
    pending: "En attente",
    approved: "Approuvé",
    declined: "Refusé",
    cancelled: "Annulé",
  },
  range: {
    range: "Du {from} au {to}",
    rangeWithDays: "{range} · {daysText}",
    day: "{days} jour",
    days: "{days} jours",
  },
  approvals: {
    title: "Validations",
    waiting: "{count} en attente",
    description:
      "Les demandes de l'équipe à valider par les RH et la direction. Vos propres demandes ne sont pas ici — quelqu'un d'autre doit les valider.",
    empty: "Rien en attente. Tout est à jour.",
    staffFallback: "Personnel",
    formerStaff: "Ancien membre du personnel",
    sent: "Envoyée le {date}",
    noteLabel: "Note pour votre décision (facultatif)",
    notePlaceholder: "Note (facultatif)",
    approve: "Approuver",
    decline: "Refuser",
    approvedToast: "Congé approuvé.",
    declinedToast: "Congé refusé.",
  },
  onLeave: {
    title: "Qui est en congé",
    today: "En congé aujourd'hui",
    todayEmpty: "Personne n'est en congé approuvé aujourd'hui.",
    upcoming: "Congés approuvés à venir",
    upcomingEmpty: "Aucun congé approuvé à venir.",
  },
  form: {
    title: "Demander un congé",
    typeLabel: "Type de congé",
    from: "Du",
    to: "Au",
    reasonLabel: "Motif (facultatif)",
    reasonPlaceholder: "Quelque chose que les RH doivent savoir ?",
    submit: "Envoyer la demande",
    submitting: "Envoi…",
    signedInAs:
      "Connecté en tant que {name}. Votre demande est envoyée aux RH et à la direction pour validation.",
    pickBothDates: "Choisissez une date de début et une date de fin.",
    rangeError:
      "La date de fin doit être le même jour que la date de début, ou après.",
    sentToast:
      "Demande de congé envoyée — les RH et la direction peuvent maintenant la voir.",
  },
  mine: {
    title: "Mes demandes",
    empty:
      "Vous n'avez pas encore demandé de congé. Vos demandes apparaîtront ici.",
    sent: "Envoyée le {date}",
    cancel: "Annuler la demande",
    cancelConfirm: "Annuler votre demande de congé pour {range} ?",
    cancelledToast: "Demande de congé annulée.",
    decidedBy: "{status} par {name}",
  },
};
