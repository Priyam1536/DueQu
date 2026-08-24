export const reminders = [
  {
    id: 1,
    title: "Electricity Bill",
    subtitle: "Due today",
    category: "Bill",
    icon: "receipt-outline",
    color: "#FF4D4D",
    urgency: "urgent",
  },
  {
    id: 2,
    title: "Car Insurance",
    subtitle: "Expires in 7 days",
    category: "Insurance",
    icon: "shield-checkmark-outline",
    color: "#FF9F1C",
    urgency: "soon",
  },
  {
    id: 3,
    title: "Laptop Warranty",
    subtitle: "24 days remaining",
    category: "Warranty",
    icon: "laptop-outline",
    color: "#4D7CFE",
    urgency: "normal",
  },
  {
    id: 4,
    title: "Netflix Subscription",
    subtitle: "Renews in 5 days",
    category: "Subscription",
    icon: "play-circle-outline",
    color: "#E50914",
    urgency: "soon",
  },
];

export const upcoming = [
  reminders[2],
  reminders[3],
  {
    id: 5,
    title: "Passport Renewal",
    subtitle: "3 months left",
    category: "Document",
    icon: "document-text-outline",
    color: "#7C5CFF",
    urgency: "normal",
  },
];