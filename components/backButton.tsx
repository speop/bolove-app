import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type BackButtonProps = {
    onPress: () => void;
    color?: string;
    size?: number;
};

export default function BackButton({ onPress, color = '#333', size = 28 }: BackButtonProps) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={styles.backButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Back"
        >
            <Ionicons name="arrow-back" size={size} color={color} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    backButton: {
        position: 'absolute',
        top: 10,
        left: 10,
        zIndex: 10,
        padding: 5,
    },
});
