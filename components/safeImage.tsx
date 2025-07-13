import React, { useState } from 'react';
import { Image, View } from 'react-native';

type SafeImageProps = {
    base64?: string | null;
    size?: number;
};

export function SafeImage({ base64, size = 200 }: SafeImageProps) {

    const [hasError, setHasError] = useState(false);
    const isValid = base64 && base64.length > 100;

    if (!isValid || hasError) {
        return (
            <View
                style={{
                    width: size,
                    height: size,
                    borderRadius: size / 10,
                    backgroundColor: 'black',
                }}
            />
        );
    }

    return (
        <Image
            source={{ uri: `data:image/jpeg;base64,${base64}` }}
            style={{
                width: size,
                height: size,
                borderRadius: size / 10,
                backgroundColor: 'black',
            }}
            onError={() => setHasError(true)}
        />
    );
}
