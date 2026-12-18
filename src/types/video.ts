export interface Video {
  id: string;
  title: string;
  description: string;
  category: string;
  thumbnailUrl: string;
  streamUrl: string;
  views: number;
  createdAt: string;
  duration: string;
  channel: {
    id: string;
    name: string;
    avatarUrl: string;
    subscribersCount: number;
  };
}