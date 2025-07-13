import { UserProfile } from "@/models/userProfile";
import { Divider, Layout, Text } from "@ui-kitten/components";
import { SafeImage } from "@/components/safeImage";
import React, { useState } from "react";
import {
    StyleSheet,
    TouchableOpacity,
    View,
    Linking,
    Alert,
    Modal,
    Pressable,
} from "react-native";
import FullscreenImageModal from "@/components/fullScreenImageModal";

export default function UserProfileComponent(props: { userProfile: UserProfile }) {
    const [isImageFullscreen, setIsImageFullscreen] = useState(false);

    const openInstagram = (handle: string) => {
        const username = handle.replace(/^@/, '');
        const appUrl = `instagram://user?username=${username}`;
        const webUrl = `https://instagram.com/${username}`;

        Linking.openURL(appUrl).catch(() => {
            Linking.openURL(webUrl).catch(() => {
                Alert.alert('Chyba', 'Nepodařilo se otevřít Instagram profil.');
            });
        });
    };

    return (
        <Layout style={{ flex: 1, width: "100%" }}>
            {/* MAIN CONTENT*/}
            <Layout style={styles.centeredHeader}>
                <TouchableOpacity onPress={() => setIsImageFullscreen(true)}>
                    <SafeImage size={200} base64={props.userProfile.photo} />
                </TouchableOpacity>
                <FullscreenImageModal
                    visible={isImageFullscreen}
                    onClose={() => setIsImageFullscreen(false)}
                    base64={props.userProfile.photo}
                />
                <Text category="h3" style={styles.centerText}>{props.userProfile.nick}</Text>
                <Text category="label" style={styles.centerText}>{props.userProfile.bio}</Text>
            </Layout>

            <Layout style={styles.container}>
                {/* Age */}
                <View style={styles.row}>
                    <View style={styles.label}>
                        <Text category="label">Věk</Text>
                    </View>
                    <View style={styles.value}>
                        <Text category="s1">{props.userProfile.age}</Text>
                    </View>
                </View>
                <Divider />

                {/* Location */}
                <View style={styles.row}>
                    <View style={styles.label}>
                        <Text category="label">Bydliště</Text>
                    </View>
                    <View style={styles.value}>
                        <Text category="s1">{props.userProfile.city}</Text>
                    </View>
                </View>
                <Divider />

                {/* Instagram */}
                <View style={styles.row}>
                    <View style={styles.label}>
                        <Text category="label">Instagram</Text>
                    </View>
                    <View style={styles.value}>
                        {props.userProfile.instagram ? (
                            <TouchableOpacity onPress={() => openInstagram(props.userProfile.instagram!)}>
                                <Text category="s1" style={styles.linkText}>
                                    @{props.userProfile.instagram.replace(/^@/, '')}
                                </Text>
                            </TouchableOpacity>
                        ) : (
                            <Text category="s1">neuvedeno</Text>
                        )}
                    </View>
                </View>
                <Divider />

                {/* Looking for */}
                <View style={styles.row}>
                    <View style={styles.label}>
                        <Text category="label">Hledá</Text>
                    </View>
                    <View style={styles.value}>
                        <Text category="s1">
                            {props.userProfile.lookingFor === 'Love' ? 'Lásku' :
                                props.userProfile.lookingFor === 'Friendship' ? 'Přátelství' :
                                    props.userProfile.lookingFor}
                        </Text>
                    </View>
                </View>
                <Divider />

                {/* Gender */}
                <View style={styles.row}>
                    <View style={styles.label}>
                        <Text category="label">Pohlaví</Text>
                    </View>
                    <View style={styles.value}>
                        <Text category="s1">
                            {props.userProfile.gender === 'Male' ? 'Muž' :
                                props.userProfile.gender === 'Female' ? 'Žena' :
                                    props.userProfile.gender}
                        </Text>
                    </View>
                </View>
                <Divider />
            </Layout>
        </Layout>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        borderRadius: 8,
        backgroundColor: 'white',
    },
    row: {
        flexDirection: 'row',
        paddingVertical: 12,
        alignItems: 'center',
    },
    label: {
        width: 100,
        paddingRight: 8,
    },
    value: {
        flex: 1,
    },
    linkText: {
        color: '#3797EF',
        textDecorationLine: 'underline',
    },
    centeredHeader: {
        alignItems: 'center',
        marginVertical: 24,
    },
    centerText: {
        textAlign: 'center',
        marginTop: 8,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBackground: {
        padding: 20,
    },
});
