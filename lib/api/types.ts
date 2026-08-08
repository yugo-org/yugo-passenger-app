/**
 * DTO types mirroring the Yugo backend (Spring services behind the gateway).
 * Keep field names identical to the backend JSON — do not rename here.
 * UI-friendly derived shapes belong in hooks/selectors, not in this file.
 */

// ---------- Shared ----------

/** Spring Data page envelope. */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface PageParams {
  page?: number;
  size?: number;
  /** e.g. "createdAt,desc" */
  sort?: string;
}

export type Role =
  | "PASSENGER"
  | "OPERATOR"
  | "ADMIN"
  | "ORG_OWNER"
  | "ORG_MANAGER"
  | "CONDUCTOR"
  | "DRIVER";

export type UserType = "REGULAR" | "STUDENT" | "SENIOR" | "DISABLED";
export type OtpType = "PHONE" | "EMAIL" | "PASSWORD_RESET";

// ---------- Auth (yugo-auth) ----------

export interface RegisterRequest {
  fullName: string;
  phone: string;
  password: string;
  email?: string;
  userType?: UserType;
  otpType?: OtpType;
  otpCode?: string;
}

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface UserResponse {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: Role;
  userType: UserType;
  kycStatus: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  active: boolean;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  /** Access-token lifetime in milliseconds. */
  expiresIn: number;
  user: UserResponse;
}

export interface OtpRequest {
  recipient: string;
  type: OtpType;
}

export interface OtpVerifyRequest extends OtpRequest {
  code: string;
}

export interface OtpResponse {
  verified: boolean;
  message: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  email?: string;
  avatarUrl?: string;
}

// ---------- Wallet (yugo-wallet) ----------

export interface WalletBalance {
  balance: number;
  currency: string;
  /** Value reserved by active tickets. */
  lockedBalance?: number;
  /** balance − lockedBalance: what can still be spent or locked. */
  availableBalance?: number;
}

export type TransactionType = "TOPUP" | "FARE" | "REFUND" | "ADJUSTMENT";
export type TransactionStatus = "PENDING" | "COMPLETED" | "FAILED" | "REVERSED" | "CANCELLED";

export interface TransactionSummary {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  referenceId: string | null;
  createdAt: string;
}

export interface Transaction extends TransactionSummary {
  walletId: string;
  externalId: string | null;
  /** Khalti payment URL to open for completing a top-up. */
  paymentUrl: string | null;
  updatedAt: string;
}

export interface TopUpRequest {
  /** Minimum 100 NPR. */
  amount: number;
}

// ---------- Trips (yugo-trip) ----------

export type TripStatus = "STARTED" | "COMPLETED" | "CANCELLED";

export interface StartTripRequest {
  routeId: string;
  method: "NFC" | "QR";
  lat: number;
  lon: number;
  deviceId: string;
  token: string;
  startStopId?: string;
}

export interface EndTripRequest {
  lat: number;
  lon: number;
  method: "NFC" | "QR";
  deviceId?: string;
  endStopId?: string;
}

export interface TripResponse {
  tripId: string;
  deviceId: string | null;
  status: TripStatus;
  baseFare: number | null;
  discountedFare: number | null;
  startedAt: string;
  completedAt: string | null;
}

export interface StopDetail {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface TripDetailResponse {
  tripId: string;
  userId: string;
  status: TripStatus;
  routeId: string;
  routeCode: string | null;
  routeName: string | null;
  fareMode: string | null;
  vehicleId: string | null;
  baseFare: number | null;
  discountedFare: number | null;
  currency: string;
  startedAt: string;
  completedAt: string | null;
  startStop: StopDetail | null;
  endStop: StopDetail | null;
}

// ---------- Routes & stops (yugo-route) ----------

export interface RouteSummary {
  routeId: string;
  code: string;
  name: string;
  stopCount: number;
  active: boolean;
}

export interface RouteDetail {
  routeId: string;
  code: string;
  name: string;
  baseFare: number;
  fareMode: "FLAT" | "DISTANCE";
  flatFare: number | null;
  farePerKm: number | null;
  /** GeoJSON LineString. */
  path: string | null;
  isActive: boolean;
  stopCount: number;
}

export interface Stop {
  stopId: string;
  code: string;
  name: string;
  landmark: string | null;
  latitude: number;
  longitude: number;
  detectionRadius: number;
  stopClass: string;
}

export interface RouteStop {
  routeId: string;
  routeCode: string;
  stopId: string;
  stopCode: string;
  stopName: string;
  latitude: number;
  longitude: number;
  sequence: number;
  distanceFromStart: number;
}

export interface FareCalculation {
  baseFare: number;
  finalFare: number;
  discountAmount: number;
  currency: string;
}

// ---------- Journey planner (yugo-routing) ----------

export type RankPreference = "FASTEST" | "CHEAPEST" | "FEWEST_TRANSFERS" | "BALANCED";
export type EtaTier = "ML" | "LIVE" | "HISTORICAL" | "STATIC" | "DEFAULT";
export type EdgeType = "RIDE" | "TRANSFER" | "WALK";

export interface JourneyRequest {
  // Give a stop UUID or lat/lon per end. Origin snaps to its nearest stop; a destination
  // given as coordinates gets a walking leg from the alighting stop to the point.
  originStopId?: string;
  destinationStopId?: string;
  originLat?: number;
  originLon?: number;
  destLat?: number;
  destLon?: number;
  maxTransfers?: number;
  preference?: RankPreference;
}

export interface StopPoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface JourneyLeg {
  type: EdgeType;
  routeId: string | null;
  routeName: string | null;
  operatorName?: string | null;
  boardStopId: string | null;
  boardStopName: string | null;
  alightStopId: string | null;
  alightStopName: string | null;
  etaSeconds: number;
  fareNpr: number;
  etaTier: EtaTier | null;
  start: StopPoint | null;
  end: StopPoint | null;
  /** [lat, lon] pairs for map rendering. */
  path: number[][] | null;
  walkSeconds: number;
  walkMeters: number;
  waitSeconds: number;
}

export interface Journey {
  rank: number;
  legs: JourneyLeg[];
  totalTimeSeconds: number;
  totalFareNpr: number;
  numTransfers: number;
  totalWalkMeters: number;
  confidence: EtaTier;
  score: number;
}

export interface JourneyResponse {
  journeys: Journey[];
  error?: string;
  appliedPreference: RankPreference;
}

// ---------- Tracking (yugo-tracking) ----------

export interface BusPosition {
  busId: string;
  lat: number;
  lon: number;
  observedAt: string;
}

/** Fleet-wide live status (all active buses, any route). lat/lon null when never seen. */
export interface FleetPosition {
  busId: string;
  routeId: string | null;
  assignedAt: string | null;
  lat: number | null;
  lon: number | null;
  lastSeen: string | null;
  online: boolean;
}

// ---------- Tap tokens (yugo-token) ----------

export interface QrTokenResponse {
  token: string;
}

// ---------- KYC / verification (yugo-auth) ----------
export type DocumentType =
  | "CITIZENSHIP"
  | "STUDENT_ID"
  | "SENIOR_CITIZEN_ID"
  | "DISABILITY_CERTIFICATE"
  | "DRIVER_LICENSE"
  | "PASSPORT"
  | "PHOTO"
  | "OTHER";

export type VerificationRequestType =
  | "STUDENT_DISCOUNT"
  | "SENIOR_DISCOUNT"
  | "DISABILITY_DISCOUNT"
  | "IDENTITY_VERIFICATION";

export type KycStatus = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";

export interface DocumentUploadResponse {
  documentId: string;
  message: string;
}

export interface VerificationSubmission {
  userId: string;
  fullName?: string;
  phone?: string;
  kycStatus?: KycStatus;
  requestType: VerificationRequestType;
  documentIds: string[];
  remarks?: string;
}

export interface DocumentDto {
  docId: string;
  docType: DocumentType;
  /** Public photo URL (already resolved server-side — render directly). */
  s3Path: string;
}

export interface VerificationRequestDto {
  requestId?: string;
  id?: string;
  requestType?: VerificationRequestType;
  kycStatus?: KycStatus;
  status?: string;
  documents?: DocumentDto[];
  remarks?: string;
  createdAt?: string;
}
