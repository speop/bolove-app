export enum NotificationType {
  Message = "Message",
  Match = "Match",
  Like = "Like",
  ProfilePictureUpdate = "ProfilePictureUpdate",
  Unknown = "Unknown"
}


export type WsNotificationPayload = {
  type: NotificationType;
  notificationKey: string;
  payload: any;
};