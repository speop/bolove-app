import {UserProfile} from "@/models/userProfile";
import {Button, Layout, ListItem, Text} from "@ui-kitten/components";
import {Alert, FlatList, RefreshControl, ScrollView, StyleSheet, TouchableOpacity} from "react-native"
import {useRouter} from "expo-router";
import React, {useEffect, useState} from "react";
import {interactionService} from "@/services/interactionService";
import {InteractionModel} from "@/models/interactionModel";
import {SafeImage} from "@/components/safeImage";
import {InteractionType} from "@/dto/interactionDto";
import {Ionicons} from '@expo/vector-icons';
import RatingModal from "@/app/ratingModal";
import {messageService} from "@/services/messageService";
import {MessageDto} from "@/dto/messageDto";
import {userProfileService} from "@/services/userProfileService";
import {useChat} from "@/app/chatScreen";
import {ProfilePictureModel} from "@/models/profilePictureModel";
import {profilePictureService} from "@/services/profilePictureService";
import {HeaderBar} from "@/components/headerBars";
import {NotificationType, WsNotificationPayload} from "@/dto/socketDto";
import {useSocket} from "@/services/socketService";
import * as Notifications from "expo-notifications";
import FullscreenImageModal from "@/components/fullScreenImageModal";

export type HomeScreenProps = {
    userProfile: UserProfile;
    setLoading: Function;
}

type NotificationPayload = {
    interactionId?: string;
}

export function HomeScreen(props: HomeScreenProps) {
    const router = useRouter();
    const { setChatData } = useChat();
    const { addMessageListener, removeMessageListener } = useSocket();
    const [likes, setLikes] = useState<InteractionModel[]>([]);
    const [matches, setMatches] = useState<InteractionModel[]>([]);
    const [latestMessages, setLatestMessages] = useState<MessageDto[] | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedLike, setSelectedLike] = useState<InteractionModel | null>(null);
    const [selectedLikeProfilePic, setSelectedLikeProfilePic] = useState<string | undefined>(undefined);
    const [refreshing, setRefreshing] = useState(false);
    const [profilePicture, setProfilePicture] = useState<string | undefined>(undefined);
    const [profilePictureModels, setProfilePictures] = useState<ProfilePictureModel[]>([]);
    const [isImageFullscreen, setIsImageFullscreen] = useState(false);


    const interactAsync = async (interaction: InteractionType) => {
        setModalVisible(false);
        if (!selectedLike) return;

        props.setLoading(true);
        let success: boolean;

        switch (interaction) {
            case InteractionType.Match:
                success = await interactionService.match(selectedLike.interaction.id);
                break;
            case InteractionType.Block:
                success = await interactionService.block(selectedLike.interaction.id);
                break;
            default:
                console.error("No compatible interaction", interaction);
                success = false;
        }

        setLikes(await interactionService.getLikes());
        setSelectedLike(null);
        setSelectedLikeProfilePic(undefined);

        props.setLoading(false);
        if (!success) {
            Alert.alert(
                "Oops!",
                "Hmm, chyba v systému. Nevadí, zkus to znovu — příště to bude lepší! 🍀",
                [{text: "Zavřít"}],
                {cancelable: true}
            );
        }
    }


    const loadData = async () => {
        try {
            const [likes, matches] = await Promise.all([
                interactionService.getLikes(),
                interactionService.getMatches().then(async (result) => {
                    if (!result) return result
                    const latest = await messageService.getLatestMessagesByInteractionIds(result.map(m => m.interaction.id)); // zavolá async funkci
                    setLatestMessages(latest);
                    return result;
                }),
                profilePictureService.getProfilePictures([props?.userProfile.id]).then(res => {
                    if (!res || res.length === 0) return;
                    setProfilePicture(res[0].base64Data)
                })
            ]);

            const allUserIds = [
                ...likes.map(m => m.userProfile.id),
                ...matches.map(m => m.userProfile.id),
            ]
            const uniqueIds = Array.from(new Set(allUserIds));
            setProfilePictures(await profilePictureService.getProfilePictures(uniqueIds));

            setLikes(likes);
            setMatches(matches);
        } catch (e) {
            console.error("An error occurred while fetching data:", e);
        }
    };
    const onRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const openInteraction = async (interaction : InteractionModel) => {
        const myId =  await userProfileService.getUserId();
        setChatData({
            myId: myId,
            toUser: interaction.userProfile,
            interactionId: interaction.interaction.id
        });

        router.push('/chatScreen');
    };


    const renderItem = ({ item}: { item: InteractionModel; index: number }) => {
        const latestMessage = latestMessages?.find(
            (m) =>
                (m.receiverId === item.interaction.fromUserId && m.senderId === item.interaction.toUserId) ||
                (m.senderId === item.interaction.fromUserId && m.receiverId === item.interaction.toUserId)
        );

        const latestMessageText =
            latestMessage?.text && latestMessage.text.length > 50
                ? latestMessage.text.slice(0, 47) + '...'
                : latestMessage?.text;


        return (
            <ListItem
                onPress={() => openInteraction(item)}
                style={{backgroundColor: 'transparent'}}
                title={`${item.userProfile.nick}`}
                description={latestMessageText ?? ""}
                accessoryLeft={<SafeImage base64={profilePictureModels.find(f => f.userId === item.userProfile.id)?.base64Data} size={35}/>}
                accessoryRight={
                    <Button
                        appearance="ghost"
                        accessoryRight={<Ionicons name="chatbubble-ellipses-outline" size={20}  />}
                        onPress={() => openInteraction(item)}
                    />
                }
            />
        )
    }

    useEffect(() => {
        loadData().catch(e => console.error("Home screen error loading data", e));
    }, [props.userProfile]);

    useEffect(() => {
        const handleNotification = async (data: WsNotificationPayload) => {
            if(data.type === NotificationType.Message) return;
            await loadData();
        };
        addMessageListener(handleNotification);

        return () => {
            removeMessageListener(handleNotification);
        };
    }, []);

    useEffect(() => {
        const responseListener = Notifications.addNotificationResponseReceivedListener(async response => {
            const notificationData = response.notification.request.content.data;
            const type = notificationData?.type as NotificationType;
            const payload = response.notification.request.content.data.payload as NotificationPayload;

            console.log("📲 User opened the notification:", type, payload);

            switch (type) {
                case NotificationType.Message:
                case NotificationType.Match:
                    // wait for interaction data to load, then open
                    await loadData();
                    const foundInteraction = [...likes, ...matches].find(
                        i => i.interaction.id === payload?.interactionId
                    );
                    if (foundInteraction) {
                        await openInteraction(foundInteraction);
                    }
                    break;

                case NotificationType.Like:
                    await loadData();

                    /*
                    const firstLike = likes[0]; // or custom selection
                    if (firstLike) {
                        setSelectedLike(firstLike);
                        setModalVisible(true);
                    }*/
                    break;

                default:
                    console.log("⚠️ Unknown notification type");
                    break;
            }
        });

        return () => {
            responseListener.remove();
        };
    }, [likes, matches]);


    return (
        <Layout style={{flex: 1, width: '100%', backgroundColor: "transparent"}}>
            <HeaderBar />
            <ScrollView
                contentContainerStyle={{flexGrow: 1}}
                style={{padding: 16}}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}>
                <Layout style={{marginVertical: 10, display: "flex", alignItems: "center", backgroundColor: "transparent"}}>
                    <TouchableOpacity onPress={() => setIsImageFullscreen(true)}>
                        <SafeImage
                            base64={profilePicture}
                            size={150}/>
                    </TouchableOpacity>
                    <Text category="h3" style={{marginTop: 20}}>{props.userProfile.nick}</Text>
                    <Text category="label">{props.userProfile.bio}</Text>
                    <Button
                        style={styles.searchButton}
                        accessoryLeft={() => (
                            <Ionicons name="search" size={20} color="white"/>
                        )}
                        onPress={() => router.replace('/background/searchScreen')}>
                        Hledat spojení
                    </Button>

                </Layout>
                <Layout style={{marginVertical: 10, display: "flex", backgroundColor: "transparent"}}>
                    <Text category="label" appearance="hint">Žádosti</Text>
                    {likes.length > 0 ? (
                        <Layout style={{display: "flex", flexDirection: "row", flexWrap: "wrap",  backgroundColor: "transparent"}}>
                            {likes.map((item) =>{
                                const pp = profilePictureModels.find(f => f.userId === item.userProfile.id)?.base64Data;
                                return (
                                <TouchableOpacity key={item.interaction.id} style={{margin: 5}} onPress={() => {
                                    setSelectedLike(item);
                                    setSelectedLikeProfilePic(pp)
                                    setModalVisible(true);
                                }}>
                                    <Layout style={{alignItems: 'center', width: 60, backgroundColor: "transparent"}}>
                                        <SafeImage base64={pp} size={40}/>
                                        <Text category="s2" style={{marginTop: 4, textAlign: 'center', fontSize: 10}}>
                                            {item.userProfile.nick}
                                        </Text>
                                    </Layout>
                                </TouchableOpacity>
                            )})}
                        </Layout>
                    ) : (
                        <Text category="s2" style={{margin: 10, fontStyle: "italic", color: "#888"}}>
                            Žádné žádosti zatím, ale to se brzy změní! ✨
                        </Text>
                    )}
                </Layout>
                <Layout style={{flex: 1, marginVertical: 10, display: "flex",  backgroundColor: "transparent"}}>
                    <Text category="label" appearance="hint">Spojení</Text>
                    <FlatList
                        style={{ backgroundColor: "transparent"}}
                        scrollEnabled={false}
                        data={matches}
                        renderItem={renderItem}
                    />
                </Layout>
            </ScrollView>
            <RatingModal opened={modalVisible}
                         userProfile={selectedLike?.userProfile}
                         userProfilePhoto={selectedLikeProfilePic}
                         invokeClose={() => setModalVisible(false)}
                         invokeDislikeAsync={() => interactAsync(InteractionType.Block)}
                         invokeLikeAsync={() => interactAsync(InteractionType.Match)}/>
            <FullscreenImageModal
                visible={isImageFullscreen}
                onClose={() => setIsImageFullscreen(false)}
                base64={profilePicture}
            />
        </Layout>
    )
}


const styles = StyleSheet.create({
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        flex: 1,
        padding: 20,
        backgroundColor: 'white',
        borderRadius: 10,
    },
    buttonsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 20,
    },
    circleButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        // shadow for iOS
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
        // elevation for Android
        elevation: 4,
    },
    likeButton: {
        backgroundColor: '#e0245e', // pink heart
    },
    dislikeButton: {
        backgroundColor: '#555', // grey cross
    },
    searchButton: {
        marginVertical: 30,
        borderRadius: 12,
        backgroundColor: '#e0245e',
        height: 50,
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
});