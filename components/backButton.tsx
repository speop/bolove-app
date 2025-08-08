import React from 'react';
import { TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {Layout} from "@ui-kitten/components";
import {relative} from "expo-file-system/build/next/pathUtilities/path";

type BackButtonProps = {
    onPress: () => void;
    color?: string;
    size?: number;
    style?: StyleProp<ViewStyle>;
};

export default function BackButton({ onPress, color = '#ccc', size = 28, style }: BackButtonProps) {
    return (
        <Layout style={[{backgroundColor: "transparent"}, style]}>
            <TouchableOpacity
                onPress={onPress}
                style={{width: size + 10, height: size + 10, position: "relative"}}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Back" >
                <Ionicons style={{position: "absolute", zIndex: 10}} name="arrow-back"  size={size} color={color} />
            </TouchableOpacity>
        </Layout>
    );
}

