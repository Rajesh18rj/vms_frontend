import React from "react";
import { Video } from "lucide-react";

const RecordViews = () => {
    return (
        <div className="p-6">
            <div className="flex items-center gap-3">
                <Video size={25} className="text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
                    Record View
                </h2>
            </div>
        </div>
    );
};

export default RecordViews;
