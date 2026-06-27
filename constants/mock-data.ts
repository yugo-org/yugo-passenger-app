export const MOCK_POPULAR_STOPS = [
  { id: "1", name: "Kathmandu Airport" },
  { id: "2", name: "Thamel" },
  { id: "3", name: "Bhaktapur" },
  { id: "4", name: "Patan" },
];

export const MOCK_ROUTE_RESULTS = [
  {
    id: "1",
    busCount: 1,
    totalTime: 45,
    totalFare: 25,
    etaConfidence: "LIVE",
    legs: [
      { type: "bus", busNumber: "23", from: "Airport", to: "Thamel", fare: 25 },
    ],
  },
];

export const MOCK_TRANSACTIONS = [
  {
    id: "1",
    type: "trip",
    label: "Trip to Thamel",
    date: new Date(),
    amount: -25,
    fareType: "Student",
  },
  {
    id: "2",
    type: "topup",
    label: "Top Up via Khalti",
    date: new Date(),
    amount: 500,
    fareType: null,
  },
];

export const TOP_UP_AMOUNTS = [100, 250, 500, 1000];
