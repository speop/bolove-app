import { View, StyleSheet} from "react-native";
//import {ProfileData} from "@/objects/profileData";
import {useEffect, useState} from "react";
import HeartLoader from "@/components/loader";
import {userProfileService} from "@/services/userProfileService";
import {Layout, Text} from "@ui-kitten/components";
import {EditProfileScreen} from "@/app/editProfileScreen";
import {UserProfile} from "@/models/userProfile";
import {getExpoPushTokenAsync} from "expo-notifications";
import {HomeScreen} from "@/app/homeScreen";
import {profilePictureService} from "@/services/profilePictureService";

export default function Index() {

    const [user, setUser] = useState<UserProfile | null>(null);
    const [userProfilePic, setUserProfilePic] = useState<string | undefined>(undefined);
    const [loading, setLoading] = useState(false);
    const [jwtToken, setJwtToken] = useState<string | null>(null);
    const [expoPushToken, setExpoPushToken] = useState<string | undefined>(undefined);
    const [notification, setNotification] = useState<Notifications.Notification | null>(null);


    const handleNotification = (notification: Notifications.Notification) => {
        setNotification(notification);
        console.log('Příchozí notifikace:', notification);
    };


    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const jwt = await userProfileService.getTokenAsync();
            if(jwt){
                setJwtToken(jwt)
                setExpoPushToken(await  userProfileService.getPushTokenAsync())
                const user = await userProfileService.getUserProfile();
                const pp =  user?.id ? await profilePictureService.getProfilePictures([user?.id]) : undefined;
                setUserProfilePic(pp?.at(0)?.base64Data);
                setUser(user);

                setUser(await userProfileService.getUserProfile())
            }
            setLoading(false);
        };

        fetchData().catch(err => console.error(err));
    }, []);

    const registerUser = async (userProfile: UserProfile) => {
        setLoading(true);
        const token = await userProfileService.registerUserAsync(userProfile);
        setJwtToken(token);
        setLoading(false);
    }


    return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
            <Layout style={{ flex: 1, width: '100%' , padding: 16 }}>
                {jwtToken === null && (
                    <Layout style={{ flex: 1, justifyContent: 'center', alignItems: 'center'}}>
                        <Text category="h4" style={{ fontWeight: 'bold', textAlign: 'center', marginBottom: 10, marginTop: 20}}>
                            Přidej se k UNILOVE ❤️
                        </Text>
                        <Text category="s1" style={{ textAlign: 'center', marginBottom: 40 }}>
                            a najdi lásku nebo přátele!
                        </Text>
                        <EditProfileScreen action="Registrovat" onAction={registerUser}></EditProfileScreen>
                    </Layout>
                )}
                {user && (
                    <HomeScreen userProfile={user} userProfilePic={userProfilePic} setLoading={setLoading} />
                )}
                {loading && (
                    <View style={styles.overlay}>
                        <HeartLoader />
                    </View>
                )}
            </Layout>
    </View>
  );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.75)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
});



