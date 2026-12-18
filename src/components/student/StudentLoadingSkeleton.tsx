import React from "react";

const StudentLoadingSkeleton = () => {
  return (
    <div className="animate-fade-in" aria-busy="true" aria-label="Loading students">
      <div className="h-[196px] w-full bg-[#2F5AE3] sm:h-[300px]" />
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">

      <div className="mb-8 p-6 rounded-[24px] bg-card ring-1 ring-border/70">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="h-12 w-full skeleton rounded-lg lg:col-span-2"></div>
          <div className="h-12 w-full skeleton rounded-lg"></div>
          <div className="h-12 w-full skeleton rounded-lg"></div>
          <div className="h-12 w-full skeleton rounded-lg"></div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div key={item} className="h-80 w-full skeleton rounded-[24px]"></div>
        ))}
      </div>
      </div>
    </div>
  );
};

export default StudentLoadingSkeleton;