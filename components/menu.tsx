import React from 'react';
import { Layout, Button } from '@ui-kitten/components';
import { Feather } from '@expo/vector-icons';
import { Dimensions } from 'react-native';

const screenHeight = Dimensions.get('window').height;

const menuItems = [
    { title: 'Profil', icon: 'user' },
    { title: 'Zprávy', icon: 'message-circle' },
    { title: 'Nastavení', icon: 'settings' },
    { title: 'Odhlásit se', icon: 'log-out' },
] as const;

export const Menu = () => {
    return (
        <Layout
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: screenHeight,
                backgroundColor: '#fff',
                zIndex: 1000,
                paddingTop: 60,
                paddingHorizontal: 20,
            }}
        >
            {menuItems.map(item => (
                <Button
                    key={item.title}
                    appearance="ghost"
                    onPress={() => {
                        console.log(`${item.title} pressed`);
                    }}
                    accessoryLeft={() => (
                        <Feather name={item.icon} size={20} color="#333" style={{ marginRight: 8 }} />
                    )}
                    style={{
                        justifyContent: 'flex-start',
                        paddingVertical: 14,
                        paddingHorizontal: 12,
                        borderBottomWidth: 0.5,
                        borderColor: '#ddd',
                        marginBottom: 6,
                    }}
                >
                    {item.title}
                </Button>
            ))}
        </Layout>
    );
};
