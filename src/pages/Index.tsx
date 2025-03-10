
import { useEffect } from 'react';
import Layout from '@/components/Layout';
import MapView from '@/components/MapView';
import { toast } from "sonner";

const Index = () => {
  useEffect(() => {
    // Display a welcome toast with basic info when the app first loads
    toast.info(
      "Welcome to BlazeWays",
      {
        description: "Stay safe with real-time wildfire tracking and evacuation routes",
        duration: 5000,
      }
    );
  }, []);

  return (
    <Layout>
      <MapView />
    </Layout>
  );
};

export default Index;
