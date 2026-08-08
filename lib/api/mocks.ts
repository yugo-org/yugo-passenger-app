import type {
  AuthResponse,
  BusPosition,
  DocumentUploadResponse,
  FareCalculation,
  FleetPosition,
  Journey,
  Page,
  RouteDetail,
  RouteStop,
  RouteSummary,
  Stop,
  Transaction,
  TransactionSummary,
  TripDetailResponse,
  TripResponse,
  UserResponse,
  VerificationRequestDto,
  WalletBalance,
} from "./types";
// Type-only imports — these live next to their service, and erasing them at
// build time keeps mocks.ts out of a runtime import cycle with the services.
import type { NearbyRoute } from "./services/route.service";
import type { Ticket } from "./services/ticket.service";

/**
 * Local mock data used when EXPO_PUBLIC_USE_MOCKS=true.
 * Shapes must stay identical to the backend DTOs in ./types.ts.
 */

export function mockDelay(ms = 600): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function mockPage<T>(content: T[]): Page<T> {
  return {
    content,
    totalElements: content.length,
    totalPages: 1,
    number: 0,
    size: content.length,
    first: true,
    last: true,
  };
}

export const mockUser: UserResponse = {
  id: "5f0f7a3e-0000-4000-8000-000000000001",
  fullName: "Ramesh Poudel",
  phone: "+9779841234567",
  email: "ramesh@example.com",
  role: "PASSENGER",
  userType: "STUDENT",
  kycStatus: "VERIFIED",
  phoneVerified: true,
  emailVerified: false,
  active: true,
  avatarUrl: null,
  createdAt: "2026-01-15T10:30:00",
  updatedAt: "2026-06-01T08:00:00",
};

export const mockAuthResponse: AuthResponse = {
  accessToken: "mock-access-token",
  refreshToken: "mock-refresh-token",
  tokenType: "Bearer",
  expiresIn: 3_600_000,
  user: mockUser,
};

export const mockBalance: WalletBalance = { balance: 1250, currency: "NPR" };

export const mockTransactions: TransactionSummary[] = [
  {
    id: "tx-1",
    type: "FARE",
    amount: -25,
    status: "COMPLETED",
    referenceId: "trip-1",
    createdAt: "2026-07-03T09:15:00Z",
  },
  {
    id: "tx-2",
    type: "TOPUP",
    amount: 500,
    status: "COMPLETED",
    referenceId: "khalti-abc",
    createdAt: "2026-07-01T14:02:00Z",
  },
  {
    id: "tx-3",
    type: "FARE",
    amount: -30,
    status: "COMPLETED",
    referenceId: "trip-2",
    createdAt: "2026-06-29T18:40:00Z",
  },
];

export function mockTopUpTransaction(amount: number): Transaction {
  return {
    id: `tx-mock-${amount}`,
    walletId: "wallet-1",
    type: "TOPUP",
    amount,
    status: "PENDING",
    referenceId: null,
    externalId: null,
    paymentUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export const mockActiveTrip: TripResponse = {
  tripId: "trip-active-1",
  deviceId: "device-1",
  status: "STARTED",
  baseFare: null,
  discountedFare: null,
  startedAt: new Date().toISOString(),
  completedAt: null,
};

export function mockCompletedTrip(tripId: string): TripResponse {
  return {
    tripId,
    deviceId: "device-1",
    status: "COMPLETED",
    baseFare: 25,
    discountedFare: 13.75,
    startedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
    completedAt: new Date().toISOString(),
  };
}

export const mockTripHistory: TripDetailResponse[] = [
  {
    tripId: "trip-1",
    userId: mockUser.id,
    status: "COMPLETED",
    routeId: "route-1",
    routeCode: "R23",
    routeName: "Airport – Thamel",
    fareMode: "DISTANCE",
    vehicleId: "veh-1",
    baseFare: 25,
    discountedFare: 13.75,
    currency: "NPR",
    startedAt: "2026-07-03T09:15:00Z",
    completedAt: "2026-07-03T09:58:00Z",
    startStop: { id: "stop-1", name: "Kathmandu Airport", latitude: 27.6981, longitude: 85.3592 },
    endStop: { id: "stop-2", name: "Thamel", latitude: 27.7154, longitude: 85.3123 },
  },
  {
    tripId: "trip-2",
    userId: mockUser.id,
    status: "COMPLETED",
    routeId: "route-2",
    routeCode: "R7",
    routeName: "Patan – Bhaktapur",
    fareMode: "FLAT",
    vehicleId: "veh-2",
    baseFare: 30,
    discountedFare: 16.5,
    currency: "NPR",
    startedAt: "2026-06-29T18:00:00Z",
    completedAt: "2026-06-29T18:40:00Z",
    startStop: { id: "stop-3", name: "Patan Durbar Square", latitude: 27.6727, longitude: 85.3253 },
    endStop: { id: "stop-4", name: "Bhaktapur", latitude: 27.671, longitude: 85.4298 },
  },
];

export const mockStops: Stop[] = [
  {
    stopId: "stop-1",
    code: "KTM-APT",
    name: "Kathmandu Airport",
    landmark: "Tribhuvan International Airport",
    latitude: 27.6981,
    longitude: 85.3592,
    detectionRadius: 50,
    stopClass: "MAJOR",
  },
  {
    stopId: "stop-2",
    code: "THM",
    name: "Thamel",
    landmark: null,
    latitude: 27.7154,
    longitude: 85.3123,
    detectionRadius: 40,
    stopClass: "MAJOR",
  },
  {
    stopId: "stop-3",
    code: "PTN",
    name: "Patan Durbar Square",
    landmark: null,
    latitude: 27.6727,
    longitude: 85.3253,
    detectionRadius: 40,
    stopClass: "MAJOR",
  },
  {
    stopId: "stop-4",
    code: "BKT",
    name: "Bhaktapur",
    landmark: null,
    latitude: 27.671,
    longitude: 85.4298,
    detectionRadius: 40,
    stopClass: "MAJOR",
  },
];

export const mockRoutes: RouteSummary[] = [
  { routeId: "route-1", code: "R23", name: "Airport – Thamel", stopCount: 12, active: true },
  { routeId: "route-2", code: "R7", name: "Patan – Bhaktapur", stopCount: 18, active: true },
];

export const mockRouteStops: RouteStop[] = mockStops.map((stop, index) => ({
  routeId: "route-1",
  routeCode: "R23",
  stopId: stop.stopId,
  stopCode: stop.code,
  stopName: stop.name,
  latitude: stop.latitude,
  longitude: stop.longitude,
  sequence: index + 1,
  distanceFromStart: index * 2.4,
}));

export const mockJourneys: Journey[] = [
  {
    rank: 1,
    legs: [
      {
        type: "RIDE",
        routeId: "route-1",
        routeName: "Airport – Thamel (R23)",
        boardStopId: "stop-1",
        boardStopName: "Kathmandu Airport",
        alightStopId: "stop-2",
        alightStopName: "Thamel",
        etaSeconds: 2700,
        fareNpr: 25,
        etaTier: "LIVE",
        start: { id: "stop-1", name: "Kathmandu Airport", lat: 27.6981, lon: 85.3592 },
        end: { id: "stop-2", name: "Thamel", lat: 27.7154, lon: 85.3123 },
        path: null,
        walkSeconds: 0,
        walkMeters: 0,
        waitSeconds: 240,
      },
    ],
    totalTimeSeconds: 2940,
    totalFareNpr: 25,
    numTransfers: 0,
    totalWalkMeters: 0,
    confidence: "LIVE",
    score: 0.92,
  },
];

export const mockBusPositions: BusPosition[] = [
  { busId: "BUS-23-01", lat: 27.7052, lon: 85.334, observedAt: new Date().toISOString() },
  { busId: "BUS-23-02", lat: 27.712, lon: 85.32, observedAt: new Date().toISOString() },
];

export const mockFleetPositions: FleetPosition[] = mockBusPositions.map((bus, index) => ({
  busId: bus.busId,
  routeId: index === 0 ? "route-1" : "route-2",
  assignedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
  lat: bus.lat,
  lon: bus.lon,
  lastSeen: bus.observedAt,
  online: true,
}));

export const mockRouteDetails: Record<string, RouteDetail> = {
  "route-1": {
    routeId: "route-1",
    code: "R23",
    name: "Airport – Thamel",
    baseFare: 20,
    fareMode: "DISTANCE",
    flatFare: null,
    farePerKm: 2.5,
    path: null,
    isActive: true,
    stopCount: 12,
  },
  "route-2": {
    routeId: "route-2",
    code: "R7",
    name: "Patan – Bhaktapur",
    baseFare: 30,
    fareMode: "FLAT",
    flatFare: 30,
    farePerKm: null,
    path: null,
    isActive: true,
    stopCount: 18,
  },
};

export function mockRouteDetail(routeId: string): RouteDetail {
  return mockRouteDetails[routeId] ?? { ...mockRouteDetails["route-1"], routeId };
}

export const mockNearbyRoutes: NearbyRoute[] = mockRoutes.map((route, index) => ({
  routeId: route.routeId,
  code: route.code,
  name: route.name,
  distanceMeters: 120 + index * 340,
}));

export const mockFareCalculation: FareCalculation = {
  baseFare: 25,
  finalFare: 13.75,
  discountAmount: 11.25,
  currency: "NPR",
};

export function mockTicket(amount: number, validityHours: number): Ticket {
  return {
    holdId: `hold-mock-${amount}`,
    lockedAmount: amount,
    remainingAmount: amount,
    settledAmount: 0,
    status: "ACTIVE",
    expiresAt: new Date(Date.now() + validityHours * 3600_000).toISOString(),
    createdAt: new Date().toISOString(),
    holdToken: `mock-hold-token-${amount}`,
  };
}

export const mockTickets: Ticket[] = [mockTicket(500, 168)];

export const mockDocumentUpload: DocumentUploadResponse = {
  documentId: "doc-mock-1",
  message: "Uploaded (mock)",
};

export const mockVerificationRequests: VerificationRequestDto[] = [
  {
    requestId: "req-mock-1",
    requestType: "STUDENT_DISCOUNT",
    kycStatus: "APPROVED",
    status: "APPROVED",
    documents: [],
    createdAt: "2026-06-01T08:00:00Z",
  },
];
