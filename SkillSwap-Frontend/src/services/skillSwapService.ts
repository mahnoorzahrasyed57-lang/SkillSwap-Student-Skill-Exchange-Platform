import type {
  ChatMessageItem,
  ConversationSummary,
  DashboardData,
  ReviewItem,
  SessionItem,
  SkillItem,
  SkillRequestItem,
  StudentUser,
} from "../types";
import { api } from "./api";

export const authService = {
  async signup(payload: {
    fullName: string;
    email: string;
    password: string;
  }) {
    const { data } = await api.post<{
      success: boolean;
      token: string;
      student: StudentUser;
    }>("/auth/signup", payload);
    return data;
  },

  async login(payload: { email: string; password: string }) {
    const { data } = await api.post<{
      success: boolean;
      token: string;
      student: StudentUser;
    }>("/auth/login", payload);
    return data;
  },

  async forgotPassword(email: string) {
    const { data } = await api.post<{ success: boolean; message: string; resetToken?: string }>("/auth/forgot-password", { email });
    return data;
  },
  async resetPassword(token: string, password: string) {
    const { data } = await api.post<{ success: boolean; message: string }>("/auth/reset-password", { token, password });
    return data;
  },
  async getMe() {
    const { data } = await api.get<{
      success: boolean;
      student: StudentUser;
    }>("/auth/me");
    return data.student;
  },
};

export const studentService = {
  async getStudents(params?: {
    search?: string;
    category?: string;
    excludeSelf?: boolean;
  }) {
    const { data } = await api.get<{
      success: boolean;
      count: number;
      students: StudentUser[];
    }>("/students", { params });
    return data.students;
  },

  async getStudentById(id: string) {
    const { data } = await api.get<{
      success: boolean;
      student: StudentUser;
    }>(`/students/${id}`);
    return data.student;
  },

  async updateProfile(payload: {
    fullName?: string;
    email?: string;
    bio?: string;
    profilePicture?: string;
    department?: string;
    university?: string;
    skillsOffered?: string[];
    skillsInterestedIn?: string[];
  }) {
    const { data } = await api.put<{
      success: boolean;
      student: StudentUser;
    }>("/students/profile", payload);
    return data.student;
  },

  async getDashboard() {
    const { data } = await api.get<{
      success: boolean;
      dashboard: DashboardData;
    }>("/students/dashboard");
    return data.dashboard;
  },
};

export const skillService = {
  async getSkills(params?: {
    search?: string;
    category?: string;
    level?: string;
    studentId?: string;
  }) {
    const { data } = await api.get<{
      success: boolean;
      skills: SkillItem[];
    }>("/skills", { params });
    return data.skills;
  },

  async getMySkills() {
    const { data } = await api.get<{
      success: boolean;
      skills: SkillItem[];
    }>("/skills/my-skills");
    return data.skills;
  },

  async createSkill(payload: {
    skillName: string;
    description?: string;
    category?: string;
    skillLevel?: SkillItem["skillLevel"];
  }) {
    const { data } = await api.post<{
      success: boolean;
      skill: SkillItem;
    }>("/skills", payload);
    return data.skill;
  },

  async updateSkill(
    id: string,
    payload: {
      skillName?: string;
      description?: string;
      category?: string;
      skillLevel?: SkillItem["skillLevel"];
    },
  ) {
    const { data } = await api.put<{
      success: boolean;
      skill: SkillItem;
    }>(`/skills/${id}`, payload);
    return data.skill;
  },

  async deleteSkill(id: string) {
    await api.delete(`/skills/${id}`);
  },
};

export const requestService = {
  async createRequest(payload: {
    receiverId: string;
    requestedSkill: string;
    message: string;
  }) {
    const { data } = await api.post<{
      success: boolean;
      request: SkillRequestItem;
    }>("/requests", payload);
    return data.request;
  },

  async getReceivedRequests() {
    const { data } = await api.get<{
      success: boolean;
      requests: SkillRequestItem[];
    }>("/requests/received");
    return data.requests;
  },

  async getSentRequests() {
    const { data } = await api.get<{
      success: boolean;
      requests: SkillRequestItem[];
    }>("/requests/sent");
    return data.requests;
  },

  async updateRequestStatus(id: string, status: "Accepted" | "Rejected") {
    const { data } = await api.put<{
      success: boolean;
      request: SkillRequestItem;
    }>(`/requests/${id}/status`, { status });
    return data.request;
  },
};

export const chatService = {
  async getConversations() {
    const { data } = await api.get<{
      success: boolean;
      conversations: ConversationSummary[];
    }>("/chat/conversations");
    return data.conversations;
  },

  async getMessagesWithStudent(studentId: string) {
    const { data } = await api.get<{
      success: boolean;
      partner: ConversationSummary["student"];
      messages: ChatMessageItem[];
    }>(`/chat/${studentId}`);
    return data;
  },

  async sendMessage(payload: {
    receiverId: string;
    messageText?: string;
    fileName?: string;
    fileUrl?: string;
    fileType?: string;
    audioUrl?: string;
  }) {
    const { data } = await api.post<{
      success: boolean;
      data: ChatMessageItem;
    }>("/chat/messages", payload);
    return data.data;
  },
};

export const sessionService = {
  async getSessions() {
    const { data } = await api.get<{
      success: boolean;
      sessions: SessionItem[];
    }>("/sessions");
    return data.sessions;
  },

  async createSession(payload: {
    otherStudentId: string;
    skill: string;
    date: string;
    time: string;
    duration?: string;
    meetingDetails?: string;
  }) {
    const { data } = await api.post<{
      success: boolean;
      session: SessionItem;
    }>("/sessions", payload);
    return data.session;
  },

  async updateSession(
    id: string,
    payload: {
      skill?: string;
      date?: string;
      time?: string;
      duration?: string;
      meetingDetails?: string;
      status?: SessionItem["status"];
    },
  ) {
    const { data } = await api.put<{
      success: boolean;
      session: SessionItem;
    }>(`/sessions/${id}`, payload);
    return data.session;
  },

  async deleteSession(id: string) {
    await api.delete(`/sessions/${id}`);
  },
};

export const reviewService = {
  async getReviews(params?: { studentId?: string; mine?: boolean }) {
    const { data } = await api.get<{
      success: boolean;
      averageRating: number;
      totalReviews: number;
      fiveStarCount: number;
      reviews: ReviewItem[];
    }>("/reviews", { params });
    return data;
  },

  async getReviewsByStudent(studentId: string) {
    const { data } = await api.get<{
      success: boolean;
      averageRating: number;
      totalReviews: number;
      fiveStarCount: number;
      reviews: ReviewItem[];
    }>(`/reviews/${studentId}`);
    return data;
  },

  async createReview(payload: {
    reviewedStudentId: string;
    skill?: string;
    rating: number;
    comment: string;
  }) {
    const { data } = await api.post<{
      success: boolean;
      review: ReviewItem;
    }>("/reviews", payload);
    return data.review;
  },

  async deleteReview(id: string) {
    await api.delete(`/reviews/${id}`);
  },
};
