import React, { useState, useEffect } from "react";
import {
    Modal,
    View,
    StyleSheet,
    Pressable,
    Image,
    Text as RNText,
} from "react-native";
import {Base64Service} from "@/services/base64Service";

type FullscreenImageModalProps = {
    base64?: string | null;
    visible: boolean;
    onClose: () => void;
};

export default function FullscreenImageModal({ base64, visible, onClose }: FullscreenImageModalProps) {
    const [isValidBase64, setIsValidBase64] = useState(false);

    // simple base64 validation (you can extend as needed)
    useEffect(() => {
        setIsValidBase64(Base64Service.isValid(base64))
    }, [base64]);

    // Compose URL for Image
    const imageUri = isValidBase64
        ? (base64?.startsWith("data:image/") ? base64 : `data:image/jpeg;base64,${base64}`)
        : null;

    return (
        <Modal visible={visible} transparent={true} animationType="fade" onRequestClose={onClose}>
            <Pressable style={styles.modalBackground} onPress={onClose}>
                <View style={styles.modalContent}>
                    {imageUri ? (
                        <Image
                            source={{ uri: imageUri }}
                            style={styles.image}
                            resizeMode="contain" // preserves original aspect ratio
                        />
                    ) : (
                        <RNText style={styles.fallbackText}>Fotka není k dispozici</RNText>
                    )}
                </View>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalBackground: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.9)",
        justifyContent: "center",
        alignItems: "center",
    },
    modalContent: {
        maxWidth: "90%",
        maxHeight: "90%",
    },
    image: {
        width: "100%",
        height: undefined,
        aspectRatio: 1, // preserve ratio - won't distort
    },
    fallbackText: {
        color: "white",
        fontSize: 18,
        textAlign: "center",
    },
});
