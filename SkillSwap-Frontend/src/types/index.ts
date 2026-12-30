export interface SkillItem {
  _id: string;
  skillName: string;
  description: string;
  category: string;
  skillLevel: "Beginner" | "Intermediate" | "Advanced" | "Expert";
  studentId:
    | string
    | {
        _id: string;
        fullName: string;
        department?: string;
        university?: string;
        profilePicture?: string;
      };
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentUser {
  _id: string;
  role?: "student" | "admin";
  isVerified?: boolean;
  fullName: string;
  email?: string;
  bio: string;
  profilePicture: string;
  department: string;
  university: string;
  skillsOffered: string[];
  skillsInterestedIn: string[];
  skills?: SkillItem[];
  categories?: string[];
  averageRating?: number;
  totalReviews?: number;
  createdAt?: string;
}

export interface SkillRequestItem {
  _id: string;
  senderId: {
    _id: string;
    fullName: string;
    department?: string;
    university?: string;
    profilePicture?: string;
  };
  receiverId: {
    _id: string;
    fullName: string;
    department?: string;
    university?: string;
    profilePicture?: string;
  };
  requestedSkill: string;
  message: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: string;
}

export interface ChatMessageItem {
  _id: string;
  senderId: string;
  receiverId: string;
  messageText: string;
  timestamp: string;
  readStatus: boolean;
  fileName?: string;
  fileUrl?: string;
  fileType?: string;
  audioUrl?: string;
}

export interface ConversationSummary {
  student: {
    _id: string;
    fullName: string;
    department?: string;
    university?: string;
    profilePicture?: string;
    skillsOffered?: string[];
  };
  skill: string;
  lastMessage: ChatMessageItem;
  unreadCount: number;
}

export interface SessionItem {
  _id: string;
  studentId: {
    _id: string;
    fullName: string;
    department?: string;
    university?: string;
    profilePicture?: string;
  };
  otherStudentId: {
    _id: string;
    fullName: string;
    department?: string;
    university?: string;
    profilePicture?: string;
  };
  skill: string;
  date: string;
  time: string;
  duration: string;
  meetingDetails?: string;
  status: "Pending" | "Accepted" | "Completed" | "Cancelled";
  createdAt?: string;
}

export interface ReviewItem {
  _id: string;
  reviewerId: {
    _id: string;
    fullName: string;
    department?: string;
    profilePicture?: string;
  };
  reviewedStudentId: {
    _id: string;
    fullName: string;
    department?: string;
    profilePicture?: string;
  };
  skill?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface DashboardData {
  student: StudentUser;
  stats: {
    totalSkills: number;
    pendingRequests: number;
    upcomingSessions: number;
    averageRating: number;
    totalReviews: number;
  };
  profileCompletion: number;
  mySkills: SkillItem[];
  upcomingSessions: SessionItem[];
  recentActivities: Array<{
    id: string;
    icon: string;
    title: string;
    detail: string;
    createdAt: string;
  }>;
}
