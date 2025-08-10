import React, { useEffect, useRef, useState } from 'react';
import {
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    TouchableOpacity,
    View,
    AppState,
    AppStateStatus, ActivityIndicator,
} from 'react-native';
import { Button, Input, Layout, Modal, Text, useTheme } from '@ui-kitten/components';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import BackButton from '@/components/backButton';
import { SafeImage } from '@/components/safeImage';
import { useSocket } from '@/services/socketService';
import { NotificationType, WsNotificationPayload } from '@/dto/socketDto';
import { messageService } from '@/services/messageService';
import { MessageDto } from '@/dto/messageDto';
import uuid from 'react-native-uuid';
import { profilePictureService } from '@/services/profilePictureService';
import { userProfileService } from '@/services/userProfileService';
import { usePushNotification } from '@/providers/pushNotification/pushNotificationContext';
import { interactionService } from '@/services/interactionService';
import {MessageListComponent} from "@/components/messageList";
import {UserProfile} from "@/models/userProfile";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import UserProfileComponent from "@/components/userProfileComponent";

const ChatScreen = () => {
    const { interactionId: routeInteractionId } = useLocalSearchParams();
    const interactionId = routeInteractionId as string;

    const [myId, setMyId] = useState<string>('');
    const [chatPartner, setChatPartner] = useState<UserProfile | null>(null);
    const [chatPartnerPicture, setChatPartnerPicture] = useState('');
    const [messageText, setMessageText] = useState('');
    const [messages, setMessages] = useState<MessageDto[]>([]);
    const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
    const [sendButtonDisable, setSendButtonDisable] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);

    const { addMessageListener, removeMessageListener } = useSocket();
    const { consumeNotification } = usePushNotification();
    const theme = useTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const window = Dimensions.get('window');
    const safeHeight = window.height - insets.top - insets.bottom;
    const safeWidth = window.width - insets.left - insets.right;

    const keyboardOffset = Platform.OS === 'ios' ? insets.top : 0;

    const loadChatPartnerData = async (interactionId: string, optionalMyId?: string) => {
        try {
            const currentMyId = optionalMyId ?? myId;
            if (!currentMyId) return;

            const interaction = await interactionService.getInteraction(interactionId);
            const partnerId = interaction?.fromUserId === currentMyId ? interaction?.toUserId : interaction?.fromUserId;
            if (!partnerId) return;

            const [profile, photo] = await Promise.all([
                userProfileService.getUserProfile(partnerId),
                profilePictureService.getProfilePictures([partnerId]),
            ]);
            setChatPartner(profile);
            setChatPartnerPicture(photo.at(0)?.base64Data ?? '');
        } catch (error) {
            console.error('Error during interaction init:', error);
        }
    };


    const loadMessages = async (id: string) => {
        try {
            setLoadingMessages(true);
            const msgs = await messageService.getMessagesByInteractionId(id);
            setMessages(msgs ?? []);
        } catch (err) {
            console.error('Error during messages load:', err);
        } finally {
            setLoadingMessages(false);
        }
    };

    const loadInteractionData = async (interactionId: string) => {
        let myId = undefined;
        try{
            const[_, resolvedMyId] = await Promise.all([
                loadMessages(interactionId),
                userProfileService.getUserId()
            ]);
            setMyId(resolvedMyId ?? "");
            myId = resolvedMyId ?? undefined;

        }catch (error) {
            console.error('Error during interaction init:', error);
        }

        loadChatPartnerData(interactionId, myId).catch(error => {console.error('Error during chat partner init:', error);});
    };

    useEffect(() => {
        if (!interactionId) return;

        loadInteractionData(interactionId);

        const notification = consumeNotification();
        if (notification?.notification.request.content.data?.notificationKey === interactionId) {
            loadMessages(interactionId);
        }

        const onAppStateChange = (state: AppStateStatus) => {
            if (state === 'active') {
                loadMessages(interactionId);
            }
        };
        const sub = AppState.addEventListener('change', onAppStateChange);

        const onMessage = async (data: WsNotificationPayload) => {
            if (data.type === NotificationType.Message && data.notificationKey === interactionId) {
                await loadMessages(interactionId);
            }
        };
        addMessageListener(onMessage);

        return () => {
            sub.remove();
            removeMessageListener(onMessage);
        };
    }, [interactionId]);

    const handleSend = async () => {
        if (!myId || !messageText.trim()) return;
        setSendButtonDisable(true);
        const newMessage: MessageDto = {
            text: messageText,
            senderId: myId,
            receiverId: '',
            id: uuid.v4(),
            sentAt: new Date().toISOString(),
        };
        await messageService.sendMessageToInteraction(newMessage, interactionId);
        setMessages((prev) => [...prev, newMessage]);
        setMessageText('');
        setSendButtonDisable(false);
    };

    return (
        <KeyboardAvoidingView
            behavior="padding"
            keyboardVerticalOffset={keyboardOffset}
            style={{ flex: 1, backgroundColor: theme['background-basic-color-1'] }}>
            {/* Header row */}
            <View style={styles.header}>
                <BackButton onPress={() => router.replace("/background")} />
                <Text style={styles.title}>{chatPartner?.nick}</Text>
                <View style={styles.rightIcons}>
                    <TouchableOpacity onPress={() => setIsBlockModalOpen(true)}>
                        <Ionicons name="ban-outline" size={24} color="red" style={{ marginRight: 16 }} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setIsPartnerModalOpen(true)}>
                        <SafeImage base64={chatPartnerPicture} size={30} />
                    </TouchableOpacity>
                </View>
            </View>
            {/* Loading indicator */}
            {loadingMessages && (
                <View style={{ paddingVertical: 8 }}>
                    <ActivityIndicator size="small" color={theme['color-primary-500']} />
                </View>
            )}

            <MessageListComponent messages={messages} myId={myId} />

            <SafeAreaView edges={['bottom']} style={styles.inputWrapper}>
                <View style={styles.inputContainer}>
                    <Input
                        style={styles.input}
                        value={messageText}
                        placeholder="Type your message..."
                        onChangeText={setMessageText}
                        multiline
                    />
                    <Button onPress={handleSend} disabled={sendButtonDisable}>
                        <Ionicons name="send" size={20} color="#fff" />
                    </Button>
                </View>
            </SafeAreaView>
            <Modal visible={isPartnerModalOpen}
                   style={{ height: safeHeight * 0.9, width: safeWidth * 0.9 }}
                   backdropStyle={styles.backdrop}
                   onBackdropPress={() => setIsPartnerModalOpen(false)}>
                <Layout style={styles.modalContainer}>
                    <BackButton onPress={() => setIsPartnerModalOpen(false)} />
                    {chatPartner && (
                        <UserProfileComponent userProfile={chatPartner} userProfilePhoto={chatPartnerPicture} />
                    )}
                </Layout>
            </Modal>
            <Modal visible={isBlockModalOpen}
                   backdropStyle={styles.backdrop}
                   style={styles.blockModalWrapper}
                   onBackdropPress={() => setIsBlockModalOpen(false)}>
                <Layout style={styles.blockModal}>
                    <Text category="s1" style={styles.modalTitle}>
                        Zablokovat uživatele?
                    </Text>

                    <Button
                        style={[styles.fullWidthButton, { marginBottom: 10 }]}
                        accessoryLeft={() => <Ionicons name="hand-left-outline" size={20} color="#fff" />}
                        onPress={async() => {
                            if (interactionId) await interactionService.block(interactionId);
                            setIsBlockModalOpen(false);
                            router.back();
                        }}>
                        Ano, zablokovat
                    </Button>
                    <Button
                        style={[styles.fullWidthButton, { marginBottom: 10 }]}
                        status="danger"
                        appearance="ghost"
                        accessoryLeft={() => <MaterialIcons name="report" size={24} color="#FF3D71" />}
                        onPress={async () => {
                            if (interactionId) await interactionService.block(interactionId);
                            if (chatPartner) await userProfileService.reportUserAsync(chatPartner.id);
                            setIsBlockModalOpen(false);
                            router.back()
                        }}>
                        Zablokovat a nahlásit
                    </Button>

                    <Button
                        appearance="ghost"
                        status="basic"
                        style={styles.fullWidthButton}
                        onPress={() => setIsBlockModalOpen(false)} >
                        Zrušit
                    </Button>
                </Layout>
            </Modal>
        </KeyboardAvoidingView>
    );
};

export default ChatScreen;

const styles = StyleSheet.create({
    header: {
        height: 60,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderColor: '#eee',
    },
    title: {
        fontWeight: 'bold',
        fontSize: 16,
        flex: 1,
        textAlign: 'center',
    },
    rightIcons: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    inputWrapper: {
        borderTopWidth: 1,
        borderColor: '#eee',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: 8,
        paddingBottom: 4,
    },
    input: {
        flex: 1,
        marginRight: 8,
        minHeight: 40,
        maxHeight: 120,
    },
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        flex: 1,
        padding: 20,
        borderRadius: 10,
    },
    blockModalWrapper: {
        justifyContent: 'flex-end',
        margin: 0,
        width: '100%',
        height: '100%',
    },

    blockModal: {
        padding: 20,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        width: '100%',
    },
    modalTitle: {
        textAlign: 'center',
        marginBottom: 20,
        fontSize: 16,
        fontWeight: '600',
    },

    fullWidthButton: {
        width: '100%',
    }
});
