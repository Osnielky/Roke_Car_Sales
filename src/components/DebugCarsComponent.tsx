import { useState } from 'react';
import { useCars } from '../context/CarContext';
import toast from 'react-hot-toast';

const DebugCarsComponent = () => {
  const { getAllCars, getAvailableCars, updateCar } = useCars();
  const [debugInfo, setDebugInfo] = useState<any>(null);

  const debugCarData = () => {
    const allCars = getAllCars();
    const availableCars = getAvailableCars();
    
    const debugData = {
      totalCars: allCars.length,
      availableCars: availableCars.length,
      carsWithImages: allCars.filter(car => car.images && car.images.length > 0).length,
      carsWithoutImages: allCars.filter(car => !car.images || car.images.length === 0).length,
      sampleCar: allCars[0] || null,
      allCarsPreview: allCars.map(car => ({
        id: car.id,
        make: car.make,
        model: car.model,
        saleStatus: car.saleStatus,
        hasImages: car.images && car.images.length > 0,
        imageCount: car.images ? car.images.length : 0,
        firstImage: car.images ? car.images[0] : null
      }))
    };

    setDebugInfo(debugData);
    console.log('🔍 Debug Cars Data:', debugData);
    
    toast.success('Debug info logged to console');
  };

  const testStatusChange = async () => {
    const allCars = getAllCars();
    if (allCars.length > 0) {
      const firstCar = allCars[0];
      const newStatus = firstCar.saleStatus === 'available' ? 'pending' : 'available';
      
      console.log('🔄 Changing car status:', {
        carId: firstCar.id,
        from: firstCar.saleStatus,
        to: newStatus,
        currentCar: firstCar
      });
      
      try {
        await updateCar(firstCar.id, { saleStatus: newStatus });
        toast.success(`Status changed from ${firstCar.saleStatus} to ${newStatus}`);
        
        // Check the updated data after a short delay
        setTimeout(() => {
          const updatedCars = getAllCars();
          const updatedCar = updatedCars.find(car => car.id === firstCar.id);
          console.log('✅ Updated car data:', updatedCar);
        }, 1000);
      } catch (error) {
        console.error('❌ Error updating car:', error);
        toast.error('Error updating car status');
      }
    } else {
      toast.error('No cars available for testing');
    }
  };

  return (
    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
      <h3 className="text-lg font-semibold mb-4">🔧 Debug Cars Data</h3>
      
      <div className="flex gap-2 mb-4">
        <button
          onClick={debugCarData}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Debug All Cars
        </button>
        <button
          onClick={testStatusChange}
          className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
        >
          Test Status Change
        </button>
      </div>

      {debugInfo && (
        <div className="bg-white p-3 rounded border">
          <h4 className="font-semibold mb-2">Debug Results:</h4>
          <pre className="text-xs overflow-auto max-h-40">
            {JSON.stringify(debugInfo, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default DebugCarsComponent;