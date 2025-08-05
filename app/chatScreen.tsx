import React, {createContext, ReactNode, useContext, useEffect, useRef, useState,} from 'react';
import {Dimensions, FlatList, KeyboardAvoidingView, Platform, StyleSheet, TouchableOpacity, View,} from 'react-native';
import {Button, Input, Layout, Modal, Text, useTheme} from '@ui-kitten/components';
import Ionicons from '@expo/vector-icons/Ionicons';
import {useRouter} from 'expo-router';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import BackButton from '@/components/backButton';
import {SafeImage} from '@/components/safeImage';
import {UserProfile} from '@/models/userProfile';
import {useSocket} from "@/services/socketService";
import {NotificationType, WsNotificationPayload} from "@/dto/socketDto";
import {messageService} from "@/services/messageService";
import {MessageDto} from "@/dto/messageDto";
import uuid from "react-native-uuid";
import UserProfileComponent from "@/components/userProfileComponent";
import {profilePictureService} from "@/services/profilePictureService";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {interactionService} from "@/services/interactionService";
import {userProfileService} from "@/services/userProfileService"; // Adjust the path to your model

// ----------------------------
// 🧠 Chat Context Definitions
// ----------------------------

export type ChatData = {
    myId: string | null;
    interactionId: string | null;
    toUser: UserProfile | null;
};

type ChatState = ChatData & {
    setChatData: (data: ChatData) => void;
};

const ChatContext = createContext<ChatState | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
    const [chatData, setChatDataState] = useState<ChatData>({
        myId: null,
        interactionId: null,
        toUser: null,
    });


    // Updates chat data (called before navigation)
    const updateChatData = (data: ChatData) => {
        setChatDataState(prev => ({ ...prev, ...data }));
    };

    return (
        <ChatContext.Provider value={{ ...chatData, setChatData: updateChatData }}>
            {children}
        </ChatContext.Provider>
    );
};

// Custom hook to consume ChatContext
export const useChat = () => {
    const context = useContext(ChatContext);
    if (!context) throw new Error('useChat must be used within ChatProvider');
    return context;
};

// ----------------------------
// 💬 ChatScreen Component
// ----------------------------

const ChatScreen = () => {
    const { myId, toUser, interactionId } = useChat();
    const { addMessageListener, removeMessageListener } = useSocket();
    const [toUserProfilePicture, setToUserProfilePicture] = useState<string>('');
    const [messageText, setMessageText] = useState('');
    const [messages, setMessages] = useState<MessageDto[]>([]);
    const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
    const flatListRef = useRef<FlatList>(null);
    const router = useRouter();

    const insets = useSafeAreaInsets();
    const window = Dimensions.get('window');
    const safeHeight = window.height - insets.top - insets.bottom;
    const safeWidth = window.width - insets.left - insets.right;

    const theme = useTheme();

    // Sends a message and appends it to the chat
    const handleSend = async () => {
        if(!myId || !interactionId) return;

        if (messageText.trim()) {
            const newMessage: MessageDto = {
                text: messageText,
                senderId: myId,
                receiverId: "",
                id: uuid.v4(),
                sentAt: new Date().toISOString(),
            };

            await messageService.sendMessageToInteraction(newMessage, interactionId);
            setMessages(prev => [...prev, newMessage]);
            setMessageText('');
        }
    };

    const loadMessages =async () => {
        console.log('load messages', interactionId);
        if (!interactionId) return;
        const messages = await messageService.getMessagesByInteractionId(interactionId)
        setMessages(messages ?? []);
    }

    useEffect(() => {
        const handleMessage = async (data: WsNotificationPayload) => {
            if(data.type !== NotificationType.Message || data.notificationKey !== interactionId) return;
            await loadMessages();
        };
        loadMessages().catch(console.error);
        addMessageListener(handleMessage);

        return () => {
            removeMessageListener(handleMessage);
        };
    }, []);

    useEffect(() => {
        const getToUserProfilePicture = async () =>{
            if(!toUser?.id){
                setToUserProfilePicture('');
                return;
            }
            const pp = await profilePictureService.getProfilePictures([toUser.id]);
            setToUserProfilePicture(pp.at(0)?.base64Data ?? '');

        }

        getToUserProfilePicture().catch(console.error);

    }, [toUser]);

    return (
        <KeyboardAvoidingView
            style={{...styles.screen, backgroundColor: theme['background-basic-color-1']}}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={80}
        >
            {/* Header row */}
            <View style={styles.header}>
                <BackButton onPress={() => router.back()} />
                <Text style={styles.title}>{toUser?.nick}</Text>
                <View style={styles.rightIcons}>
                    <TouchableOpacity onPress={() => setIsBlockModalOpen(true)}>
                        <Ionicons name="ban-outline" size={24} color="red" style={{ marginRight: 16 }} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setIsPartnerModalOpen(true)}>
                            <SafeImage base64={toUserProfilePicture} size={30} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Message list */}
            <FlatList
                style={styles.messageList}
                data={messages}
                ref={flatListRef}
                onContentSizeChange={() => {
                    if (flatListRef.current) {
                        flatListRef.current.scrollToEnd({ animated: true });
                    }
                }}
                keyExtractor={(_, index) => index.toString()}
                renderItem={({ item }) => {
                    const timestamp = new Date(item.sentAt); // ISO UTC string → Date
                    const formattedDate = `${timestamp.toLocaleDateString()} ${timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                    })}`;

                    return (
                        <View
                            style={[
                                styles.messageBubble,
                                item.senderId === myId ? styles.myMessage : styles.otherMessage,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.timestamp,
                                    item.senderId === myId ? styles.alignRight : styles.alignLeft,
                                ]}
                            >
                                {formattedDate}
                            </Text>
                            <Text style={styles.messageText}>{item.text}</Text>
                        </View>
                    );
                }}
            />

            {/* Input row - stays above rounded bottom via SafeAreaView */}
            <SafeAreaView edges={['bottom']} style={styles.inputWrapper}>
                <View style={styles.inputContainer}>
                    <Input
                        style={styles.input}
                        value={messageText}
                        placeholder="Type your message..."
                        onChangeText={setMessageText}
                        multiline
                    />
                    <Button onPress={handleSend}>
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
                    {toUser && (
                        <UserProfileComponent userProfile={toUser} userProfilePhoto={toUserProfilePicture} />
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
                            if (toUser) await userProfileService.reportUserAsync(toUser.id);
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

// ----------------------------
// 🎨 Stylesheet
// ----------------------------

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        borderTopRightRadius: 15,
        borderTopLeftRadius: 15,
    },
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
    messageList: {
        flex: 1,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    messageBubble: {
        padding: 10,
        borderRadius: 8,
        marginVertical: 4,
        maxWidth: '80%',
    },
    myMessage: {
        backgroundColor: '#5A7684',
        alignSelf: 'flex-end',
    },
    otherMessage: {
        backgroundColor: '#817D8C',
        alignSelf: 'flex-start',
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
    messageText: {
        fontSize: 14,
    },
    timestamp: {
        fontSize: 10,
        color: '#B4B8C2',
        marginBottom: 4,
        textAlign: 'right',
    },
    alignRight: {
        textAlign: 'right',
    },

    alignLeft: {
        textAlign: 'left',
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
