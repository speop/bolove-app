import {HeaderBar} from "@/components/headerBars";
import React, {useEffect, useState} from "react";
import {Layout, Text} from "@ui-kitten/components";
import {UserProfile, UserProfileRegistrationRequest} from "@/models/userProfile";
import {ProfileComponent} from "@/components/profileComponent";
import {userProfileService} from "@/services/userProfileService";
import {profilePictureService} from "@/services/profilePictureService";
import {StyleSheet, View} from "react-native";
import HeartLoader from "@/components/loader";
import {useRouter} from "expo-router";

const EditProfileScreen = () => {
    const [userProfile, setUserProfile] = useState<UserProfile | undefined>(undefined);
    const [profilePicture, setProfilePicture] = useState<string | undefined> (undefined);
    const [loading, setLoading] = useState(false);

    const router = useRouter();

    const loadData = async () => {
        setLoading(true);
        const p = await userProfileService.getUserProfile();
        if (p) setUserProfile(p);

        const pp = await profilePictureService.getProfilePicture();
        setProfilePicture(pp?.base64Data);
        setLoading(false);
    }

    const saveUserProfile = async (data: UserProfileRegistrationRequest) => {
       setLoading(true);
       await userProfileService.updateUserAsync(data);
       setLoading(false);
       router.replace("/background");
    }

    useEffect(() => {
        loadData().catch(console.error);
    }, []);

    return (
        <Layout style={{flex: 1, width: '100%', backgroundColor: "transparent"}}>
            <HeaderBar />
            <Text category="h6" style={{marginVertical: 10}}>Editace profilu</Text>
            <ProfileComponent onAction={saveUserProfile} action={"Aktualizovat"} userProfile={userProfile} profilePicture={profilePicture} />
            {loading && (
                <View style={styles.overlay}>
                    <HeartLoader />
                </View>
            )}
        </Layout>
    )
}

export default EditProfileScreen;

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.75)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
})