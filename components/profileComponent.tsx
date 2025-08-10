import React, {useEffect, useState} from 'react';
import {StyleSheet, Image, Alert, Dimensions, TouchableOpacity, KeyboardAvoidingView, Platform} from 'react-native';
import {Button, Card, Input, Layout, Radio, Text, Toggle, Modal,useTheme,  Icon, IconElement, IconProps} from '@ui-kitten/components';
import {Gender, LookingForType} from "@/dto/userProfileDto";
import {UserProfile, UserProfileRegistrationRequest} from "@/models/userProfile";
import * as ImagePicker from 'expo-image-picker';
import Eula from "@/app/background/eula";
import Markdown from "react-native-markdown-display";
import Ionicons from '@expo/vector-icons/Ionicons';
import {useSafeAreaInsets} from "react-native-safe-area-context";

const MAX_PHOTO_SIZE_MB = 10;
export const IMAGE_RADIUS = 20;

export type ProfileScreenProps = {
    userProfile?: UserProfile;
    profilePicture?: string;
    onAction: (userProfile: UserProfileRegistrationRequest) => Promise<void>;
    action: string;
};
const {height: windowHeight, width: windowWidth} = Dimensions.get('window');

const eulaShort = `
1. **Použití aplikace**: Aplikace je určena pro seznamování a párování od 21.8.2025 do 24.8.2025.
2. **Zákaz zasílání citlivých a nevhodných dat**: Zakazuje se zasílání citlivých údajů (např. rodná čísla, čísla kreditních karet). Porušení je na odpovědnosti uživatele.
3. **Smazání dat**: Všechna data budou smazána k 31.8.2025.
4. **Věk**: Pouze pro osoby starší 18 let.
`

export const ProfileComponent = (props: ProfileScreenProps) =>
{
    const theme = useTheme();

    const [nick, setNick] = useState(props.userProfile?.nick ??'');
    const [age, setAge] = useState( props.userProfile?.age ?? 18);
    const [ageError, setAgeError] = useState<string | null>(null); // Error message for age
    const [gender, setGender] = useState<Gender | undefined>(props.userProfile?.gender);
    const [lookingFor, setLookingFor] = useState(props.userProfile?.lookingFor ?? LookingForType.Love);
    const [location, setLocation] = useState<string | undefined>(props.userProfile?.city);
    const [instagramHandle, setInstagramHandle] = useState<string | undefined>(props.userProfile?.instagram);
    const [bio, setBio] = useState<string | undefined>(props.userProfile?.bio ?? "Pojďme na kafe a uvidíme, co bude! ☕️❤️");
    const [photo, setPhoto] = useState<string | undefined>(props.profilePicture);
    const [eulaAccepted, setEulaAccepted] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const [registerEnabled, setRegisterEnabled] = useState(false);

    const [nextEnabled, setNextEnabled] = useState(false);
    const [currentPage, setCurrentPage] = useState(0);

    const insets = useSafeAreaInsets();
    const keyboardOffset = Platform.OS === 'ios' ? insets.top : 0;

    const onAgeChange = (value: string) => {
        // Allow only numeric input and ignore non-numeric
        if (/^\d*$/.test(value)) {
            const numAge = parseInt(value);

            // Set the new value to state and validate
            setAge(numAge);

            if (numAge < 18 || numAge > 120 || isNaN(numAge)) {
                setAgeError('Věk musí být mezi 18 a 120.');
            } else {
                setAgeError(null); // Clear error if valid
            }
        }
    };

    const pickImage = async () => {
        let permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permissionResult.granted) {
            alert("Je vyžadováno povolení pro přístup k mediální knihovně!");
            return;
        }

        let pickerResult = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
            base64: true,
        });

        if (!pickerResult.canceled && pickerResult.assets.length !== 0) {

            const asset = pickerResult.assets[0];
            console.log( asset.fileSize? asset.fileSize / 1024 / 1024 : 0);

            if (!asset.fileSize || asset.fileSize > MAX_PHOTO_SIZE_MB  * 1024 * 1024) {
                Alert.alert("Soubor je příliš velký", `Obrázek překračuje limit velikosti ${MAX_PHOTO_SIZE_MB}MB. Vyberte prosím menší obrázek.`);
                return
            }

            setPhoto(asset.base64 ?? undefined)
        }
    };

    const actionButtonPress = async () => {
        setLoading(true);
        const userProfile = new UserProfileRegistrationRequest({
            photo: photo!,
            city: location,
            bio: bio,
            nick: nick,
            gender: gender!,
            age: age,
            lookingFor: lookingFor,
            instagram: instagramHandle
        })

        await props.onAction(userProfile);
        setLoading(false);
    }

    useEffect(() => {

        if (currentPage === 0) {
            setNextEnabled(nick != null && nick.trim().length > 0);
        }
        else if (currentPage === 1) {
            setNextEnabled(ageError === null || ageError === '');
        }
        else if (currentPage === 2) {
            setNextEnabled(gender != null);
        }
        else if (currentPage === 3) {
            setNextEnabled(true);
        }
        else if (currentPage === 5){
            setNextEnabled(photo != null && photo.trim().length > 0);
        }

        setRegisterEnabled(eulaAccepted && !loading)

    }, [nick, currentPage, ageError, gender, photo, eulaAccepted, loading]);

    useEffect(() => {
        if (!props.userProfile) return;

        setNick(props.userProfile.nick ?? '');
        setAge(props.userProfile.age ?? 18);
        setGender(props.userProfile.gender);
        setLookingFor(props.userProfile.lookingFor ?? LookingForType.Love);
        setLocation(props.userProfile.city);
        setInstagramHandle(props.userProfile.instagram);
        setBio(props.userProfile.bio ?? "Pojďme na kafe a uvidíme, co bude! ☕️❤️");
    }, [props.userProfile]);

    useEffect(() => {
        setPhoto(props.profilePicture);
    }, [props.profilePicture]);

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
            keyboardVerticalOffset={keyboardOffset}
            style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: "transparent" }}>
            {currentPage === 0 && (
                <Input
                    label="Jméno"
                    value={nick}
                    onChangeText={setNick}
                    style={{ marginVertical: 10, width: '100%' }}
                />
            )}
            {currentPage === 1 && (
                <Input
                    label="Věk"
                    keyboardType="numeric"
                    value={isNaN(age) ? '' : age.toString()}
                    onChangeText={onAgeChange}
                    caption={ageError}
                    status={ageError ? 'danger' : 'basic'}
                    style={{
                        marginVertical: 10,
                        width: '100%',
                        marginBottom: ageError ? 1 : 20
                    }}
                />
            )}
            {currentPage === 2 && (
                <Layout style={{...styles.container, justifyContent: "flex-start", backgroundColor: "transparent"}} level='1'>
                    <Text category="label" appearance="hint" style={{width: "100%", marginVertical: 5}}>Jsem </Text>
                    <Radio checked={gender === Gender.Male} onChange={() => setGender(Gender.Male)} style={{alignSelf: "flex-start", marginBottom: 20 }}>
                        Muž
                    </Radio>
                    <Radio checked={gender === Gender.Female} onChange={() => setGender(Gender.Female)} style={{alignSelf: "flex-start", marginBottom: 20 }}>
                        Žena
                    </Radio>
                    <Text category="label" appearance="hint" style={{width: "100%", marginVertical: 5}}>a hledám </Text>
                    <Radio checked={lookingFor === LookingForType.Love} onChange={() => setLookingFor(LookingForType.Love)} style={{alignSelf: "flex-start", marginBottom: 20 }}>
                        Lásku
                    </Radio>
                    <Radio checked={lookingFor === LookingForType.Friendship} onChange={() => setLookingFor(LookingForType.Friendship)} style={{alignSelf: "flex-start", marginBottom: 20 }}>
                        Přátelství
                    </Radio>
                </Layout>
            )}
            {currentPage === 3 && (
                <Layout style={styles.container} level='1'>
                    <Input
                        label="Bydlím v"
                        value={location}
                        caption="nepovinné"
                        onChangeText={setLocation}
                        style={{ marginVertical: 10, width: '100%' }}
                    />
                    <Input
                        label="ale na Instagramu mě najdeš jako"
                        value={instagramHandle}
                        caption="nepovinné"
                        onChangeText={setInstagramHandle}
                        style={{ marginVertical: 10, width: '100%' }}
                    />

                </Layout>
            )}
            {currentPage === 4 && (
                <Input
                    label="Něco o mně:"
                    value={bio}
                    caption={`nepovinné ${bio?.length ?? 0}/200`}
                    multiline={true}
                    onChangeText={(text) => setBio(text.slice(0, 200))}
                    style={{ marginVertical: 10, width: '100%' }}
                    textStyle={{minHeight: 75}}
                />
            )}
            {currentPage === 5 && (
                <Layout style={[
                    styles.container,
                    {
                        width: '100%',
                    },
                ]} level='1'>
                    <Text category="label" appearance="hint" style={{width: "100%", marginVertical: 5}}>Takhle vypadám </Text>
                    <Card style={{ marginBottom: 16, flex: 1, alignItems: "center", minWidth: "100%"}}>
                    {photo ? (
                        <>
                            <TouchableOpacity onPress={pickImage}>
                                <Image
                                    source={{ uri: `data:image/jpeg;base64,${photo}` }}
                                    style={{ width: 200, height: 200, borderRadius: IMAGE_RADIUS }}

                                />
                            </TouchableOpacity>
                            <Button
                                status='danger'
                                size='small'
                                appearance='outline'
                                style={{width: "auto", marginVertical: 10, alignSelf: 'center'}}
                                onPress={() => {setPhoto(undefined)}}
                                accessoryLeft={(props) => (
                                    <Ionicons
                                        name="trash-bin"
                                        size={16}
                                        color={(props?.style as any)?.color ?? '#fff'}
                                    />
                                )}
                            />
                        </>
                    ) : (
                        <Text appearance="hint" style={{ marginBottom: 16 }}>
                            Není vybraná žádna fotka
                        </Text>
                    )}

                    </Card>
                    <Button status="basic" onPress={pickImage} style={{ marginBottom: 20, alignSelf: "flex-start" }}
                            accessoryLeft={(props) => (
                                <Ionicons name={!photo ? "add-circle-outline" : "refresh-outline"}
                                          size={16}
                                          color="#555"/>
                            )}>
                        {photo ? "Změnit fotku" : "Vybrat fotku"}
                    </Button>
                </Layout>
            )}
            {currentPage === 6 && (
                <Layout style={styles.container}>
                    <Text category="label" appearance="hint" style={{width: "100%", marginVertical: 5}}>Závěrem od tebe budeme potřebovat</Text>
                    <Text category="h5">Souhlas s podmínkami použití:</Text>
                    <Card style={styles.card}>
                        <Markdown style={{
                            body: { color: theme['text-basic-color'] },
                            heading1: { color: theme['text-basic-color'] },
                            heading2: { color: theme['text-basic-color'] },
                            // další elementy můžeš přidat podle potřeby
                        }}>{eulaShort}</Markdown>

                        <Button appearance='ghost' onPress={() => setModalVisible(true)}>
                            Přečíst celou EULA
                        </Button>

                        <Toggle
                            checked={eulaAccepted}
                            onChange={setEulaAccepted}>
                            Souhlasím s podmínkami
                        </Toggle>
                    </Card>
                </Layout>
            )}
            <Modal
                visible={modalVisible}
                style={{ height: windowHeight * 0.9, width: windowWidth * 0.9 }}
                backdropStyle={styles.backdrop}
                onBackdropPress={() => setModalVisible(false)}>
                <Layout style={styles.modalContainer}>
                    <Eula embedded={true}/>
                    <Button onPress={() => setModalVisible(false)}>Zavřít</Button>
                </Layout>
            </Modal>
            <Layout style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', backgroundColor: "transparent"}}>
                {currentPage > 0 && (
                    <Button appearance="outline" onPress={() => setCurrentPage(curr => curr - 1)} style={{ width: '45%' }}>
                        Zpět
                    </Button>
                )}

                {currentPage < 6 && (
                    <Button appearance="outline" onPress={() => {setCurrentPage(curr => curr + 1); setEulaAccepted(false)}} style={{ width: '45%' }} disabled={!nextEnabled}>
                        Pokračovat
                    </Button>
                )}
                {currentPage === 6 && (
                    <Button onPress={(actionButtonPress)} style={{ width: '45%' }} disabled={!registerEnabled}>
                        {props.action}
                    </Button>
                )}
            </Layout>
        </KeyboardAvoidingView>
    );
};



const styles = StyleSheet.create({
    container: {
        backgroundColor: "transparent",
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 10,
        width: '100%',
    },
    radio: {
        margin: 2,
    },
    text: {
        marginVertical: 5,
        fontSize: 16,
    },
    card: {
        padding: 15,
        margin: 10,

    },
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        flex: 1,
        zIndex: 2000,
        padding: 20,
        borderRadius: 10,
    },
});
