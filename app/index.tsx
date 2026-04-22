import { Camera } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
import { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function Index() {
  const [image, setImage] = useState<string | null>(null);

  // Open Camera
  const openCamera = async () => {
    const permission = await Camera.requestCameraPermissionsAsync();
    if (!permission.granted) {
      alert("Camera permission is required!");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  // Open Gallery
  const openGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      alert("Gallery permission is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const saveImage = async () => {
    if (!image) {
      alert("No image selected!");
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert("Gallery permission is required!");
      return;
    }
    try {
      await MediaLibrary.saveToLibraryAsync(image);
      alert("Saved to gallery!");
    } catch (error) {
      console.log(error);
      alert("Failed to save image");
    }
  };

  return (
    <View style={[styles.container]}>
      <Text style={styles.text}>Rafi Ghadhanfar Muhammad - 00000108353</Text>
      <TouchableOpacity onPress={openCamera}>
        <View style={styles.button}>
          <Text style={styles.buttonText}>Open Camera</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity onPress={openGallery}>
        <View style={styles.button}>
          <Text style={styles.buttonText}>Open Gallery</Text>
        </View>
      </TouchableOpacity>
      {image && (
        <>
          <Image
            source={{ uri: image }}
            style={styles.image}
            resizeMode="cover"
          />
          <TouchableOpacity
            onPress={() => {
              setImage(null);
            }}
          >
            <View style={[styles.button, { backgroundColor: "#ff2c2c" }]}>
              <Text style={styles.buttonText}>Clear Image</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={saveImage}>
            <View style={[styles.button, { backgroundColor: "#2c96ff" }]}>
              <Text style={styles.buttonText}>Save Image</Text>
            </View>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 24,
  },
  text: {
    marginBottom: 10,
    textAlign: "center",
  },
  button: {
    marginVertical: 5,
    minWidth: 150,
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ba70e3",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  image: {
    minWidth: "100%",
    minHeight: 200,
    aspectRatio: 4 / 3,
    marginVertical: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#ba70e3",
  },
});
