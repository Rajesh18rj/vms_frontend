import React from "react";
import { Heart } from "lucide-react";

const FavouriteCameras = () => {
    return (
        <div className="p-6">
            <div className="flex items-center gap-3">
                <Heart size={25} className="text-rose-500" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
                    Favourites
                </h2>
            </div>
        </div>
    );
};

export default FavouriteCameras;
