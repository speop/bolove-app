import React from 'react';
import {Dimensions, StyleSheet, TouchableOpacity} from 'react-native';

import { Layout, Modal, ModalProps} from "@ui-kitten/components";
import { Ionicons } from '@expo/vector-icons';
import UserProfileComponent from "@/components/userProfileComponent";
import BackButton from "@/components/backButton";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {UserProfile} from "@/models/userProfile";

type RatingModalProps = ModalProps & {
    opened: boolean;
    invokeClose: () => void;
    userProfile: UserProfile | null | undefined;
    userProfilePhoto: string | undefined;
    invokeLikeAsync: () => Promise<void>;
    invokeDislikeAsync: () => Promise<void>;
};

const RatingModal = (props: RatingModalProps)=> {

    const insets = useSafeAreaInsets();
    const window = Dimensions.get('window');
    const safeHeight = window.height - insets.top - insets.bottom;
    const safeWidth = window.width - insets.left - insets.right;

    return (
        <Modal visible={props.opened}
               style={{ height: safeHeight * 0.9, width: safeWidth * 0.9 }}
               backdropStyle={styles.backdrop}
               onBackdropPress={props.invokeClose}>
            <Layout style={styles.modalContainer}>
                <BackButton onPress={props.invokeClose} />
                {props.userProfile && (
                    <UserProfileComponent userProfile={props.userProfile} userProfilePhoto={props.userProfilePhoto} />
                )}
                <Layout style={styles.buttonsRow}>
                    <TouchableOpacity
                        style={[styles.circleButton, styles.dislikeButton]}
                        onPress={props.invokeDislikeAsync}>
                        <Ionicons name="close-circle" size={32} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.circleButton, styles.likeButton]}
                        onPress={props.invokeLikeAsync}>
                        <Ionicons name="heart" size={32} color="white" />
                    </TouchableOpacity>
                </Layout>
            </Layout>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        flex: 1,
        padding: 20,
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
        elevation: 4,
    },
    likeButton: {
        backgroundColor: '#e0245e', // pink heart
    },
    dislikeButton: {
        backgroundColor: '#555', // grey cross
    },
});

export default RatingModal;
