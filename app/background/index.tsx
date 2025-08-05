import {View, StyleSheet} from "react-native";
import {useEffect, useState} from "react";
import HeartLoader from "@/components/loader";
import {userProfileService} from "@/services/userProfileService";
import {Layout, Text} from "@ui-kitten/components";
import {ProfileComponent} from "@/components/profileComponent";
import {UserProfile, UserProfileRegistrationRequest} from "@/models/userProfile";

import {HomeScreen} from "@/app/background/homeScreen";
import asyncStorage from "@react-native-async-storage/async-storage/src/AsyncStorage";

export default function Index() {

    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(false);
    const [jwtToken, setJwtToken] = useState<string | null>(null);


    const fetchUserProfile = async () => {
        // just to make sure we have correctly set up expo notifications.

        await  userProfileService.validatePushTokenAsync();
        const user = await userProfileService.getUserProfile();
        setUser(user);

    }

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const jwt = await userProfileService.getTokenAsync();
            if(jwt) {
                setJwtToken(jwt)
                await fetchUserProfile()
            }
            setLoading(false);
        };

        fetchData().catch(err => console.error(err));
    }, []);



    const registerUser = async (userProfile: UserProfileRegistrationRequest) => {
        setLoading(true);
        const token = await userProfileService.registerUserAsync(userProfile);
        setJwtToken(token)
        await fetchUserProfile();
        setLoading(false);
    }

    return (
    <View
      style={{
          flex: 1,
          justifyContent: "center", alignItems: "center",
          backgroundColor: "transparent"}}>
            <Layout style={{ flex: 1, width: '100%', backgroundColor: "transparent"}}>
                {jwtToken === null && (
                    <Layout style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: "transparent"}}>
                        <Text category="h4" style={{ fontWeight: 'bold', textAlign: 'center', marginBottom: 10, marginTop: 100}}>
                            Přidej se k <Text style={styles.uniloveText}>UNILOVE</Text>
                        </Text>
                        <Text category="s1" style={{ textAlign: 'center', marginBottom: 40 }}>
                            a najdi lásku nebo přátele!
                        </Text>
                        <ProfileComponent action="Registrovat" onAction={registerUser}></ProfileComponent>
                    </Layout>
                )}
                {user && (
                    <HomeScreen userProfile={user} setLoading={setLoading} />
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
    uniloveText: {
        fontFamily: 'Anton_400Regular',
        fontSize: 32,
        color: '#A7D8F1',
        letterSpacing: 2,
    },
});



