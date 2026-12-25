import Avatar from './Avatar';

export default function AvatarPair({ friend, className = 'h-9 w-9 text-[14px]' }: { friend: string; className?: string }) {
  return (
    <span className="flex">
      <Avatar name="You" className={className} />
      <Avatar name={friend} friend className={`${className} -ml-2.5 ring-2 ring-white`} />
    </span>
  );
}
