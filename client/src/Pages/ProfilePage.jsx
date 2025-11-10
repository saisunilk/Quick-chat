import React, { useState, useEffect } from 'react'
import assets from '../assets/assets';
import {useNavigate} from 'react-router-dom'
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import toast from 'react-hot-toast';


const ProfilePage = () => {
      const {authUser, updateProfile} = useContext(AuthContext)
      
      const [selectedImg, setSelectedImg] = useState(null)
      
      useEffect(() => {
        if (authUser) {
          setName(authUser.fullName || '');
          setBio(authUser.bio || '');
        }
      }, [authUser])
      const navigate = useNavigate();
      const [name, setName] = useState(authUser?.fullName || '')
      const [bio, setBio] = useState(authUser?.bio || '')

      const handlesubimt = async(e)=>{
        e.preventDefault();
        try {
          if(!selectedImg){
            await updateProfile({fullName: name, bio});
            navigate('/');
            return;
          }

          const reader = new FileReader();
          reader.onload = async () => {
            const base64Image = reader.result;
            console.log("Image read successfully, preparing to upload...");
            
            // Ensure the image is not too large
            if (base64Image.length > 5242880) { // 5MB
              toast.error("Image is too large. Please choose a smaller image (max 5MB).");
              return;
            }

            try {
              console.log("Sending profile update request...");
              await updateProfile({
                profilePic: base64Image,
                fullName: name,
                bio
              });
              console.log("Profile updated successfully");
              toast.success("Profile updated successfully!");
              navigate('/');
            } catch (error) {
              console.error('Error updating profile:', error);
              toast.error(error.response?.data?.message || "Failed to update profile. Please try again.");
            }
          };

          reader.onerror = (error) => {
            console.error('Error reading file:', error);
            toast.error("Failed to process image. Please try again.");
          };

          reader.readAsDataURL(selectedImg);
        } catch (error) {
          console.error('Error in form submission:', error);
          toast.error("An error occurred. Please try again.");
        }

        
      }

  return (
    <div className='min-h-screen bg-cover bg-no-repeat flex items-center
    justify-center'>
      <div className='w-5/6 max-w-2xl backdrop-blur-2xl text-gray-300 border-2
      border-gray-600 flex items-center justify-between max-sm:flex-col-reverse
      rounded-lg '>
        <form onSubmit={handlesubimt} className='flex flex-col gap-5 p-10 flex-1'>
          <h3 className='text-lg'>Profile Details</h3>
          <label htmlFor="avatar" className='flex items-center gap-3 cursor-pointer'>
          <input onChange={(e)=>setSelectedImg(e.target.files[0])} type="file"  id="avatar" accept='.png,.jpg,.jpeg'  hidden/>
          <img src={selectedImg ? URL.createObjectURL(selectedImg) : assets.avatar_icon} alt="" 
          className={`w-12 h-12 ${selectedImg && 'rounded-full'}`}/>
          upload profile image
          </label>
          <input onChange={(e)=>setName(e.target.value)} value={name} 
          type="text" required placeholder='your name' className='p-2 border border-gray-500 rounded-md focus-outline-none
          focus:ring-2 focus:ring-voilet-500' />
          <textarea onChange={(e)=>setBio(e.target.value)} value={bio} 
           placeholder='write bio ' required className='p-2 border 
          border-gray-500 rounded-md focus:outline-none focus:ring-2
          focus:ring-violet-500' rows={4}></textarea>
          <button type="submit" className='bg-gradient-to-r from-purple-400
          to-violet-600 text-white p-2 rounded-full text-lg cursor-pointer'>Save</button>
        </form>
        <img className={`max-w-44 aspect-square rounded-full mx-10 max-sm:mt-10 ${selectedImg && 'rounded-full'}`} src={authUser?.profilePic  || assets.logo_icon} />
      </div>
      
    </div>
  )
}

export default ProfilePage
