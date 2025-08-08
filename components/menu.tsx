import React, {useEffect, useRef, useState} from 'react';
import {Alert, Animated, Dimensions, Linking, StyleSheet} from 'react-native';
import { Layout, Button, Text, useTheme } from '@ui-kitten/components';
import { Feather } from '@expo/vector-icons';
import BackButton from "@/components/backButton";
import {profilePictureService} from "@/services/profilePictureService";
import {SafeImage} from "@/components/safeImage";
import {userProfileService} from "@/services/userProfileService";
import {useRouter} from "expo-router";

const screenWidth = Dimensions.get('window').width;
const logItem = { title: 'Log', icon: 'file', page: '/loggerScreen' } as const;

const menuItems = [
    { title: 'Domů', icon: 'home' , page: "/background" },
    { title: 'Upravit Profil', icon: 'user' , page: "/background/editProfileScreen" },
    { title: 'Hledat spojení', icon: 'search', page: '/background/searchScreen' },
    { title: 'Pravidla a podmínky', icon: 'file-text', page: "/background/eula" },
    ...(process.env.APP_ENV === 'dev' ? [logItem] : []),
] as const;

type DrawerMenuProps = {
    visible: boolean;
    onClose: () => void;
};

export const DrawerMenu = ({ visible, onClose }: DrawerMenuProps) => {
    const [profilePic, setProfilePic] = useState<string | undefined>(undefined);
    const router = useRouter();

    const translateX = useRef(new Animated.Value(-screenWidth)).current;
    const theme = useTheme();

    const loadData = async () => {
        setProfilePic((await profilePictureService.getProfilePicture())?.base64Data);

    }

    const deleteProfile = async () => {
        Alert.alert(
            'Opravdu chcete smazat účet?',
            'Tento krok je nevratný. Váš účet nebude možné obnovit.',
            [
                {
                    text: 'Zrušit',
                    style: 'cancel',
                },
                {
                    text: 'Smazat účet',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await userProfileService.deleteMyProfileAsync();
                            router.replace('/background');
                        } catch {
                            Alert.alert('Chyba', 'Nepodařilo se smazat účet. Zkuste to později.');
                        }
                    },
                },
            ],
            { cancelable: false }
        );
    };

    useEffect(() => {
        loadData().catch(console.error);
        Animated.timing(translateX, {
            toValue: visible ? 0 : -screenWidth,
            duration: 300,
            useNativeDriver: true,
        }).start();

    }, [visible]);

    const backgroundColor = theme['background-basic-color-3'];


    return (
        <Animated.View style={[styles.container, { backgroundColor, transform: [{ translateX }] }]}>
            <Layout style={[styles.content, { backgroundColor }]}>
                <BackButton onPress={onClose} style={{alignSelf: "flex-start"}}/>
                <Text category="label" appearance="hint" style={{width: "100%", marginBottom: 20}}>Nabídka </Text>
                <SafeImage size={100} base64={profilePic} />
                <Button
                    status="danger"
                    appearance="outline"
                    style={{marginTop: 10, marginBottom: 30}}
                    onPress={deleteProfile}>
                    Odstranit účet
                </Button>

                {menuItems.map(item => (
                    <Button
                        key={item.title}
                        appearance="ghost"
                        onPress={() => {
                            onClose();
                            router.replace(item.page);
                        }}
                        accessoryLeft={(props) => (
                            <Feather
                                name={item.icon}
                                size={20}
                                color={(props?.style as any)?.color ?? theme['text-basic-color']}
                                style={{ marginRight: 8 }}
                            />
                        )}
                        style={styles.menuItem}
                    >
                        {item.title}
                    </Button>
                ))}
                <Button
                    appearance="ghost"
                    style={styles.menuItem}
                    onPress={() => Linking.openURL('https://unilove.xyz/redirect-date')}
                    accessoryLeft={(props) => (
                        <Feather
                            name="user-plus"
                            size={20}
                            color={(props?.style as any)?.color ?? theme['text-basic-color']}
                            style={{ marginRight: 8 }}
                        />
                    )}>
                    UNITED seznamka naživo
                </Button>
            </Layout>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        position: 'absolute',
        top: 0,
        left: 0,
        bottom: 0,
        width: screenWidth * 0.75,
        zIndex: 1000,
        elevation: 10,
        borderTopRightRadius: 15,
        borderBottomRightRadius: 15,
    },
    content: {
        flex: 1,
        borderTopRightRadius: 15,
        borderBottomRightRadius: 15,
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: 20,
    },
    menuItem: {
        justifyContent: 'flex-start',
        alignSelf: 'stretch',
        paddingVertical: 14,
        paddingHorizontal: 12,
        borderBottomWidth: 0.5,
        borderColor: '#444',
        marginBottom: 6,
        flexDirection: 'row',
        alignItems: 'center',
    },
});
