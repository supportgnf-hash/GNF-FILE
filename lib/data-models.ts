export type UserRole = "ADMIN" | "MEMBER"
export type PaymentStatus = "PENDING" | "PROCESSING" | "SUCCESSFUL" | "FAILED" | "CANCELLED" | "REFUNDED"

export interface User { id: string; email: string; role: UserRole; createdAt: string }
export interface Member { id: string; userId: string; displayName: string; status: "ACTIVE" | "PENDING" | "PAUSED"; joinedAt: string; poolId: string }
export interface Contribution { id: string; memberId: string; amount: number; dueAt: string; status: PaymentStatus; reference?: string }
export interface Payout { id: string; memberId: string; cycleId: string; amount: number; scheduledAt: string; status: "SCHEDULED" | "PAID" | "ON_HOLD" }
export interface Transaction { id: string; memberId: string; contributionId?: string; payoutId?: string; amount: number; status: PaymentStatus; createdAt: string }
export interface Notification { id: string; userId: string; title: string; body: string; readAt?: string; createdAt: string }
export interface SupportTicket { id: string; userId?: string; category: string; subject: string; status: "OPEN" | "IN_PROGRESS" | "RESOLVED"; createdAt: string }
export interface Announcement { id: string; title: string; body: string; publishedAt: string; audience: "ALL" | "MEMBERS" | "ADMINS" }
export interface GroupSettings { contributionAmount: number; frequency: string; safetyDeposit: number; memberLimit: number; payoutAmount: number; currency: string }
export interface AuditLog { id: string; actorId: string; action: string; targetType: string; targetId: string; createdAt: string }
