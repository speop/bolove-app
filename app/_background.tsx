import React from 'react';
import { ImageBackground, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';

export default function BackgroundLayout() {
    return (
        <ImageBackground
            source={require('@/assets/images/pozadi.png')}
            style={styles.background}
            resizeMode="cover"
        >
            <Slot />
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
    },
});
