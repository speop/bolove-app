import {View, StyleSheet} from "react-native";
import {useEffect, useState} from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
import HeartLoader from "@/components/loader";
import {userProfileService} from "@/services/userProfileService";
import {Button, Layout, Text} from "@ui-kitten/components";
import {ProfileComponent} from "@/components/profileComponent";
import {UserProfile, UserProfileRegistrationRequest} from "@/models/userProfile";

import {HomeScreen} from "@/app/background/homeScreen";
import {locationService} from "@/services/locationService";
import {DevAsyncStorageClearButton} from "@/lib/clearer";

export default function Index() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [userIsBlocked, setUserIsBlocked] = useState(false);
    const [loading, setLoading] = useState(false);
    const [jwtToken, setJwtToken] = useState<string | null>(null);
    const [terminated, setTerminated] = useState(false);
    const [isInFestivalArea, setIsInFestivalArea] = useState(false);

    const fetchUserProfile = async () => {
        await userProfileService.validatePushTokenAsync();
        const user = await userProfileService.getUserProfile(null, () => setUserIsBlocked(true));
        setUser(user);
    }

    useEffect(() => {
        const checkTimeBomb = async () => {
            const now = new Date();
            const deadline = new Date("2025-08-31T23:59:59");

            if (now > deadline) {
                console.warn("🚨 App is past deadline, clearing storage and terminating.");
                await AsyncStorage.clear();
                setTerminated(true);
                return;
            }

            setLoading(true);
            const jwt = await userProfileService.getTokenAsync();
            if (jwt) {
                setJwtToken(jwt);
                await fetchUserProfile();
            }
            setLoading(false);
        };

        (async () => {
            try {
                const allowedLocation = await locationService.isInFestivalArea();
                setIsInFestivalArea(allowedLocation);
            } catch (error) {
                console.error('Chyba v useEffect:', error);
            }
        })();
        checkTimeBomb().catch(err => console.error(err));

    }, []);

    const registerUser = async (userProfile: UserProfileRegistrationRequest) => {
        setLoading(true);
        const token = await userProfileService.registerUserAsync(userProfile);
        setJwtToken(token)
        await fetchUserProfile();
        setLoading(false);
    }

    if (terminated) {
        return (
            <View style={styles.centered}>
                <Text category="h4" style={{ textAlign: 'center', color: 'red' }}>
                    Aplikace byla ukončena.
                </Text>
            </View>
        );
    }

    return (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "transparent" }}>
            <Layout style={{ flex: 1, width: '100%', backgroundColor: "transparent" }}>
                {jwtToken === null && isInFestivalArea && (
                    <Layout style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: "transparent" }}>
                        <Text category="h4" style={{ fontWeight: 'bold', textAlign: 'center', marginBottom: 10, marginTop: 100 }}>
                            Přidej se k <Text style={styles.uniloveText}>UNILOVE</Text>
                        </Text>
                        <Text category="s1" style={{ textAlign: 'center', marginBottom: 40 }}>
                            a najdi lásku nebo přátele!
                        </Text>
                        <ProfileComponent action="Registrovat" onAction={registerUser} />
                    </Layout>
                )}
                {jwtToken === null &&  !isInFestivalArea && (
                    <Layout style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: "transparent" }}>
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ fontSize: 16, padding: 20, textAlign: 'center' }}>
                                Tato aplikace je dostupná pouze účastníkům festivalu UNITED ve Vsetíně.
                            </Text>
                        </View>
                    </Layout>
                )}
                {user && !userIsBlocked && (
                    <HomeScreen userProfile={user} setLoading={setLoading} />
                )}
                {!loading && userIsBlocked &&(
                    <Layout style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                        <Text category="h5" status="danger" style={{ textAlign: 'center', marginBottom: 16 }}>
                            Účet byl zablokován 🚫
                        </Text>
                        <Text appearance="hint" style={{ textAlign: 'center' }}>
                            Tato aplikace pro vás momentálně není dostupná.{"\n"}
                            Pokud se jedná o omyl, kontaktujte podporu.
                        </Text>
                        <DevAsyncStorageClearButton/>
                    </Layout>
                )}
                {loading && (
                    <View style={styles.overlay}>
                        <HeartLoader />
                    </View>
                )}
                {!loading && !user && !userIsBlocked  &&(
                    <DevAsyncStorageClearButton/>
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
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'black',
    },
});
